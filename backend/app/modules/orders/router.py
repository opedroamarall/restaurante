from datetime import datetime
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException

from app.core.rbac import Role, require_roles
from app.core.store import DATASTORE
from app.modules.orders.schemas import CheckoutRequest, OrderChargeUpdate, OrderCreate, OrderItemCreate, OrderItemUpdate, OrderStatus
from app.modules.orders.service import add_event, build_order_lines, get_table, subtract_inventory_for_order

router = APIRouter(prefix="/orders", tags=["orders"])


def _recalculate_order_amounts(order: dict):
    subtotal = round(sum((item.get("subtotal") or 0) for item in order.get("items", [])), 2)
    channel = order.get("created_channel") or ("customer_qr" if order.get("created_by") == "customer_qr" else "waiter_manual")
    if channel == "customer_qr":
        discount = round(subtotal * 0.05, 2)
        service_fee = 0.0
    else:
        waiter_discount_percent = float(order.get("waiter_discount_percent") or 0)
        waiter_service_fee_percent = float(order.get("waiter_service_fee_percent") or 0)
        discount = round(subtotal * (waiter_discount_percent / 100), 2)
        service_fee = round(subtotal * (waiter_service_fee_percent / 100), 2)
    order["subtotal"] = subtotal
    order["discount"] = discount
    order["service_fee"] = service_fee
    order["total"] = round(subtotal - discount + service_fee, 2)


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
    alerts = subtract_inventory_for_order(tenant_id, item_payloads, payload.ignore_stock_conflict)

    order = {
        "id": f"ord_{len(DATASTORE['orders'][tenant_id]) + 1}",
        "tenant_id": tenant_id,
        "table_id": payload.table_id,
        "customer_id": payload.customer_id,
        "items": lines,
        "subtotal": total,
        "waiter_discount_percent": payload.waiter_discount_percent,
        "waiter_service_fee_percent": payload.waiter_service_fee_percent,
        "discount": round(total * (payload.waiter_discount_percent / 100), 2),
        "service_fee": round(total * (payload.waiter_service_fee_percent / 100), 2),
        "total": round(
            total - round(total * (payload.waiter_discount_percent / 100), 2) + round(total * (payload.waiter_service_fee_percent / 100), 2),
            2,
        ),
        "status": "pending",
        "created_by": user["id"],
        "created_channel": "waiter_manual",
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


@router.post("/{order_id}/items")
def add_order_item(
    order_id: str,
    payload: OrderItemCreate,
    user=Depends(require_roles(Role.WAITER, Role.MANAGER, Role.ADMIN)),
):
    tenant_id = user["tenant_id"]
    order = next((item for item in DATASTORE["orders"][tenant_id] if item["id"] == order_id), None)
    if not order:
        raise HTTPException(status_code=404, detail="Pedido nao encontrado.")
    if order["status"] in {"paid", "cancelled"}:
        raise HTTPException(status_code=400, detail="Nao e possivel editar um pedido encerrado.")

    item_payload = payload.model_dump()
    lines, _ = build_order_lines(tenant_id, [item_payload])
    alerts = subtract_inventory_for_order(tenant_id, [item_payload], True)
    order["items"].extend(lines)
    _recalculate_order_amounts(order)
    for alert in alerts:
        add_event(tenant_id, "whatsapp_stock_alert_queued", alert)
    add_event(tenant_id, "order_item_added", {"order_id": order_id, "line_id": lines[0]["line_id"]})
    return {"order": order, "added_line": lines[0], "alerts": alerts}


@router.patch("/{order_id}/items/{line_id}")
def update_order_item(
    order_id: str,
    line_id: str,
    payload: OrderItemUpdate,
    user=Depends(require_roles(Role.WAITER, Role.MANAGER, Role.ADMIN)),
):
    tenant_id = user["tenant_id"]
    order = next((item for item in DATASTORE["orders"][tenant_id] if item["id"] == order_id), None)
    if not order:
        raise HTTPException(status_code=404, detail="Pedido nao encontrado.")
    if order["status"] in {"paid", "cancelled"}:
        raise HTTPException(status_code=400, detail="Nao e possivel editar um pedido encerrado.")

    target_index = None
    for idx, line in enumerate(order.get("items", [])):
        current_line_id = line.get("line_id") or f"idx-{idx}"
        if current_line_id == line_id:
            target_index = idx
            break
    if target_index is None:
        raise HTTPException(status_code=404, detail="Item da comanda nao encontrado.")

    line = order["items"][target_index]
    if payload.notes is not None:
        line["notes"] = payload.notes
    if payload.quantity is not None:
        line["quantity"] = payload.quantity
        line["subtotal"] = round((line.get("unit_price") or 0) * payload.quantity, 2)
    _recalculate_order_amounts(order)
    add_event(tenant_id, "order_item_updated", {"order_id": order_id, "line_id": line_id})
    return {"order": order, "updated_line": line}


@router.delete("/{order_id}/items/{line_id}")
def remove_order_item(
    order_id: str,
    line_id: str,
    user=Depends(require_roles(Role.WAITER, Role.MANAGER, Role.ADMIN)),
):
    tenant_id = user["tenant_id"]
    order = next((item for item in DATASTORE["orders"][tenant_id] if item["id"] == order_id), None)
    if not order:
        raise HTTPException(status_code=404, detail="Pedido nao encontrado.")
    if order["status"] in {"paid", "cancelled"}:
        raise HTTPException(status_code=400, detail="Nao e possivel editar um pedido encerrado.")

    next_items = []
    removed = None
    for idx, line in enumerate(order.get("items", [])):
        current_line_id = line.get("line_id") or f"idx-{idx}"
        if current_line_id == line_id:
            removed = line
            continue
        next_items.append(line)
    if removed is None:
        raise HTTPException(status_code=404, detail="Item da comanda nao encontrado.")

    if not next_items:
        order["items"] = []
        order["subtotal"] = 0.0
        order["discount"] = 0.0
        order["service_fee"] = 0.0
        order["total"] = 0.0
        order["status"] = "cancelled"
        order["cancelled_at"] = datetime.now().isoformat(timespec="seconds")
        order["cancelled_by_user_id"] = user["id"]
        add_event(tenant_id, "order_cancelled_by_item_removal", {"order_id": order_id, "line_id": line_id})

        has_other_open_orders = any(
            item["table_id"] == order["table_id"] and item["status"] not in {"paid", "cancelled"}
            for item in DATASTORE["orders"][tenant_id]
        )
        if not has_other_open_orders:
            table = get_table(tenant_id, order["table_id"])
            if table:
                table["status"] = "available"
                table["customer_id"] = None
        return {"order": order, "removed_line": removed}

    order["items"] = next_items
    _recalculate_order_amounts(order)
    add_event(tenant_id, "order_item_removed", {"order_id": order_id, "line_id": line_id})
    return {"order": order, "removed_line": removed}


@router.patch("/{order_id}/charges")
def update_order_charges(
    order_id: str,
    payload: OrderChargeUpdate,
    user=Depends(require_roles(Role.WAITER, Role.MANAGER, Role.ADMIN)),
):
    tenant_id = user["tenant_id"]
    order = next((item for item in DATASTORE["orders"][tenant_id] if item["id"] == order_id), None)
    if not order:
        raise HTTPException(status_code=404, detail="Pedido nao encontrado.")
    if order["status"] in {"paid", "cancelled"}:
        raise HTTPException(status_code=400, detail="Nao e possivel alterar pedido encerrado.")

    order["waiter_discount_percent"] = payload.waiter_discount_percent
    order["waiter_service_fee_percent"] = payload.waiter_service_fee_percent
    _recalculate_order_amounts(order)
    add_event(
        tenant_id,
        "order_charges_updated",
        {
            "order_id": order_id,
            "waiter_discount_percent": payload.waiter_discount_percent,
            "waiter_service_fee_percent": payload.waiter_service_fee_percent,
        },
    )
    return {"order": order}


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

    base_total = round(sum(order["total"] for order in open_orders), 2)
    discount_amount = round((base_total * payload.discount_percent) / 100, 2)
    service_fee_amount = round((base_total * payload.service_fee_percent) / 100, 2)
    total = round(max(base_total - discount_amount + service_fee_amount, 0), 2)
    open_order_ids = [order["id"] for order in open_orders]
    current_session_key = "|".join(sorted(open_order_ids))
    partial_received = round(
        sum(
            item.get("paid_amount", 0)
            for item in DATASTORE["payments"][tenant_id]
            if item.get("status") == "partial"
            and item.get("table_id") == table_id
            and item.get("session_key") == current_session_key
        ),
        2,
    )
    remaining_before = round(max(total - partial_received, 0), 2)
    if remaining_before <= 0:
        raise HTTPException(status_code=400, detail="Esta conta ja foi totalmente quitada.")

    paid_amount = round(payload.paid_amount if payload.paid_amount is not None else remaining_before, 2)
    if paid_amount <= 0:
        raise HTTPException(status_code=400, detail="Valor pago invalido.")
    if paid_amount < remaining_before and not payload.allow_partial:
        raise HTTPException(status_code=400, detail="Valor pago menor que o restante da conta.")

    paid_at = datetime.now().isoformat(timespec="seconds")
    is_partial = paid_amount < remaining_before
    payment = {
        "id": f"pay_{uuid4().hex[:10]}",
        "table_id": table_id,
        "order_ids": open_order_ids,
        "session_key": current_session_key,
        "method": payload.payment_method.value,
        "base_amount": base_total,
        "discount_percent": payload.discount_percent,
        "discount_amount": discount_amount,
        "service_fee_percent": payload.service_fee_percent,
        "service_fee_amount": service_fee_amount,
        "amount": remaining_before if is_partial else total,
        "paid_amount": paid_amount,
        "change": round(max(paid_amount - remaining_before, 0), 2),
        "status": "partial" if is_partial else "approved",
        "remaining_after": round(max(remaining_before - paid_amount, 0), 2),
        "split_people": payload.split_people,
        "external_reference": payload.external_reference,
        "approved_at": paid_at,
        "processor": "manual_pdv_demo",
        "received_by_user_id": user["id"],
        "received_by_name": user["name"],
        "received_by_role": user["role"],
    }
    DATASTORE["payments"][tenant_id].append(payment)

    if not is_partial:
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
            {"table_id": table_id, "base_total": base_total, "total": total, "payment_method": payload.payment_method.value, "payment_id": payment["id"]},
        )
        add_event(
            tenant_id,
            "payment_completed",
            {
                "table_id": table_id,
                "payment_id": payment["id"],
                "received_by_role": user["role"],
                "received_by_name": user["name"],
                "base_total": base_total,
                "total": total,
            },
        )
        return {"status": "paid", "total": total, "remaining": 0, "payment": payment, "fiscal_event": fiscal_event}

    add_event(
        tenant_id,
        "payment_partial",
        {
            "table_id": table_id,
            "payment_id": payment["id"],
            "received_by_role": user["role"],
            "received_by_name": user["name"],
            "remaining_after": payment["remaining_after"],
        },
    )
    return {
        "status": "partial",
        "total": total,
        "remaining": payment["remaining_after"],
        "payment": payment,
    }


@router.post("/tables/{table_id}/cancel")
def cancel_table_orders(
    table_id: str,
    user=Depends(require_roles(Role.WAITER, Role.CASHIER, Role.MANAGER, Role.ADMIN)),
):
    tenant_id = user["tenant_id"]
    open_orders = [
        order
        for order in DATASTORE["orders"][tenant_id]
        if order["table_id"] == table_id and order["status"] not in {"paid", "cancelled"}
    ]
    if not open_orders:
        raise HTTPException(status_code=400, detail="Mesa sem comanda em aberto para cancelar.")

    for order in open_orders:
        order["status"] = "cancelled"
        order["cancelled_at"] = datetime.now().isoformat(timespec="seconds")
        order["cancelled_by_user_id"] = user["id"]

    table = get_table(tenant_id, table_id)
    if table:
        table["status"] = "available"
        table["customer_id"] = None

    add_event(
        tenant_id,
        "table_order_cancelled",
        {
            "table_id": table_id,
            "order_ids": [order["id"] for order in open_orders],
            "cancelled_by_role": user["role"],
            "cancelled_by_name": user["name"],
        },
    )
    return {"status": "cancelled", "table_id": table_id, "cancelled_orders": [order["id"] for order in open_orders]}


@router.get("/payments")
def list_payments(user=Depends(require_roles(Role.WAITER, Role.CASHIER, Role.MANAGER, Role.ADMIN))):
    return DATASTORE["payments"][user["tenant_id"]]
