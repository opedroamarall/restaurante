from datetime import datetime
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException

from app.core.rbac import Role, require_roles
from app.core.store import DATASTORE
from app.modules.orders.schemas import CheckoutRequest, OrderCreate, OrderStatus
from app.modules.orders.service import add_event, build_order_lines, get_table, subtract_inventory_for_order

router = APIRouter(prefix="/orders", tags=["orders"])


@router.get("")
def list_orders(user=Depends(require_roles(Role.WAITER, Role.CASHIER, Role.MANAGER, Role.ADMIN))):
    return DATASTORE["orders"][user["tenant_id"]]


@router.get("/kds")
def kitchen_display(user=Depends(require_roles(Role.WAITER, Role.MANAGER, Role.ADMIN))):
    return [
        order
        for order in DATASTORE["orders"][user["tenant_id"]]
        if order["status"] in {"pending", "preparing"}
    ]


@router.post("")
def create_order(payload: OrderCreate, user=Depends(require_roles(Role.WAITER, Role.MANAGER, Role.ADMIN))):
    tenant_id = user["tenant_id"]
    table = get_table(tenant_id, payload.table_id)
    if not table:
        raise HTTPException(status_code=404, detail="Mesa nao encontrada.")

    item_payloads = [item.model_dump() for item in payload.items]
    lines, total = build_order_lines(tenant_id, item_payloads)
    alerts = subtract_inventory_for_order(tenant_id, item_payloads)

    order = {
        "id": f"ord_{len(DATASTORE['orders'][tenant_id]) + 1}",
        "tenant_id": tenant_id,
        "table_id": payload.table_id,
        "customer_id": payload.customer_id,
        "items": lines,
        "total": total,
        "status": "pending",
        "created_by": user["id"],
        "created_at": datetime.now().isoformat(timespec="seconds"),
        "paid_at": None,
    }
    DATASTORE["orders"][tenant_id].append(order)
    table["status"] = "occupied"
    table["customer_id"] = payload.customer_id

    add_event(tenant_id, "order_created", {"order_id": order["id"], "table_id": payload.table_id})
    for alert in alerts:
        add_event(tenant_id, "whatsapp_stock_alert_queued", alert)

    return {"order": order, "alerts": alerts}


@router.post("/{order_id}/status")
def update_order_status(
    order_id: str,
    status: OrderStatus,
    user=Depends(require_roles(Role.WAITER, Role.MANAGER, Role.ADMIN)),
):
    order = next((item for item in DATASTORE["orders"][user["tenant_id"]] if item["id"] == order_id), None)
    if not order:
        raise HTTPException(status_code=404, detail="Pedido nao encontrado.")
    order["status"] = status.value
    add_event(user["tenant_id"], "order_status_changed", {"order_id": order_id, "status": status.value})
    return order


@router.post("/tables/{table_id}/checkout")
def checkout_table(
    table_id: str,
    payload: CheckoutRequest,
    user=Depends(require_roles(Role.WAITER, Role.CASHIER, Role.MANAGER, Role.ADMIN)),
):
    tenant_id = user["tenant_id"]
    open_orders = [
        order
        for order in DATASTORE["orders"][tenant_id]
        if order["table_id"] == table_id and order["status"] not in {"paid", "cancelled"}
    ]
    if not open_orders:
        raise HTTPException(status_code=400, detail="Mesa sem consumo em aberto.")

    total = round(sum(order["total"] for order in open_orders), 2)
    paid_amount = round(payload.paid_amount if payload.paid_amount is not None else total, 2)
    if paid_amount < total:
        raise HTTPException(status_code=400, detail="Valor pago menor que o total da conta.")

    paid_at = datetime.now().isoformat(timespec="seconds")
    payment = {
        "id": f"pay_{uuid4().hex[:10]}",
        "table_id": table_id,
        "order_ids": [order["id"] for order in open_orders],
        "method": payload.payment_method.value,
        "amount": total,
        "paid_amount": paid_amount,
        "change": round(max(paid_amount - total, 0), 2),
        "status": "approved",
        "external_reference": payload.external_reference,
        "approved_at": paid_at,
        "processor": "manual_pdv_demo",
        "received_by_user_id": user["id"],
        "received_by_name": user["name"],
        "received_by_role": user["role"],
    }
    DATASTORE["payments"][tenant_id].append(payment)

    for order in open_orders:
        order["status"] = "paid"
        order["paid_at"] = paid_at
        order["payment_id"] = payment["id"]

    table = get_table(tenant_id, table_id)
    if table:
        table["status"] = "available"
        table["customer_id"] = None

    fiscal_event = add_event(
        tenant_id,
        "fiscal_invoice_requested",
        {"table_id": table_id, "total": total, "payment_method": payload.payment_method.value, "payment_id": payment["id"]},
    )
    add_event(
        tenant_id,
        "payment_completed",
        {
            "table_id": table_id,
            "payment_id": payment["id"],
            "received_by_role": user["role"],
            "received_by_name": user["name"],
            "total": total,
        },
    )
    return {"status": "paid", "total": total, "payment": payment, "fiscal_event": fiscal_event}


@router.get("/payments")
def list_payments(user=Depends(require_roles(Role.WAITER, Role.CASHIER, Role.MANAGER, Role.ADMIN))):
    return DATASTORE["payments"][user["tenant_id"]]
