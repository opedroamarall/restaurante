from datetime import datetime

from fastapi import APIRouter, HTTPException

from app.core.store import DATASTORE, TENANT_ID
from app.modules.orders.service import add_event, build_order_lines, get_table, subtract_inventory_for_order
from app.modules.public.schemas import PublicOrderCreate, WaiterCallCreate

router = APIRouter(prefix="/public", tags=["public"])


@router.get("/restaurant")
def restaurant_context():
    tenant = DATASTORE["tenants"][TENANT_ID]
    return {
        "id": tenant["id"],
        "name": tenant["name"],
        "loyalty_offer": "Cadastre-se no clube e ganhe 5% de desconto hoje.",
    }


@router.get("/menu")
def public_menu():
    return [item for item in DATASTORE["menu_items"][TENANT_ID] if item["active"]]


@router.get("/tables/{table_id}/orders")
def public_table_orders(table_id: str):
    table = get_table(TENANT_ID, table_id)
    if not table:
        raise HTTPException(status_code=404, detail="Mesa nao encontrada.")
    return [
        order
        for order in DATASTORE["orders"][TENANT_ID]
        if order["table_id"] == table_id and order["status"] != "paid"
    ]


@router.get("/tables/{table_id}/waiter-call-status")
def public_waiter_call_status(table_id: str):
    table = get_table(TENANT_ID, table_id)
    if not table:
        raise HTTPException(status_code=404, detail="Mesa nao encontrada.")

    table_events = [
        event
        for event in DATASTORE["events"][TENANT_ID]
        if event["type"] == "waiter_call_requested" and event["payload"].get("table_id") == table_id
    ]
    last_event = table_events[-1] if table_events else None
    last_ack_event = next(
        (
            event
            for event in reversed(table_events)
            if event["payload"].get("acknowledged")
        ),
        None,
    )
    return {
        "has_pending_call": bool(last_event and not last_event["payload"].get("acknowledged")),
        "last_call_event_id": last_event["id"] if last_event else None,
        "last_acknowledged_event_id": last_ack_event["id"] if last_ack_event else None,
        "last_acknowledged_at": last_ack_event["payload"].get("acknowledged_at") if last_ack_event else None,
    }


@router.post("/orders")
def public_create_order(payload: PublicOrderCreate):
    table = get_table(TENANT_ID, payload.table_id)
    if not table:
        raise HTTPException(status_code=404, detail="Mesa nao encontrada.")

    customer = next(
        (item for item in DATASTORE["customers"][TENANT_ID] if item["id"] == payload.customer_id),
        None,
    )
    if not customer and table.get("customer_id"):
        customer = next(
            (item for item in DATASTORE["customers"][TENANT_ID] if item["id"] == table.get("customer_id")),
            None,
        )

    item_payloads = [item.model_dump() for item in payload.items]
    lines, total = build_order_lines(TENANT_ID, item_payloads)
    loyalty_enabled = bool(customer and customer.get("loyalty_opt_in"))
    discount = round(total * 0.05, 2) if loyalty_enabled else 0
    # Fluxo publico do cliente deve priorizar continuidade operacional.
    # Em caso de conflito de estoque, registra alerta mas nao bloqueia o envio para cozinha.
    alerts = subtract_inventory_for_order(TENANT_ID, item_payloads, True)

    order = {
        "id": f"ord_{len(DATASTORE['orders'][TENANT_ID]) + 1}",
        "tenant_id": TENANT_ID,
        "table_id": payload.table_id,
        "customer_id": customer["id"] if customer else payload.customer_id,
        "items": lines,
        "subtotal": total,
        "discount": discount,
        "total": round(total - discount, 2),
        "status": "pending",
        "created_by": "customer_qr",
        "created_channel": "customer_qr",
        "created_at": datetime.now().isoformat(timespec="seconds"),
        "paid_at": None,
    }
    DATASTORE["orders"][TENANT_ID].append(order)
    table["status"] = "occupied"
    if customer:
        table["customer_id"] = customer["id"]

    add_event(TENANT_ID, "customer_qr_order_created", {"order_id": order["id"], "table_id": payload.table_id})
    add_event(
        TENANT_ID,
        "kitchen_display_queue_updated",
        {"order_id": order["id"], "table_id": payload.table_id, "status": order["status"]},
    )
    for alert in alerts:
        add_event(TENANT_ID, "whatsapp_stock_alert_queued", alert)

    return {"order": order, "alerts": alerts}


@router.post("/waiter-call")
def public_waiter_call(payload: WaiterCallCreate):
    table = get_table(TENANT_ID, payload.table_id)
    if not table:
        raise HTTPException(status_code=404, detail="Mesa nao encontrada.")

    customer = next(
        (item for item in DATASTORE["customers"][TENANT_ID] if item["id"] == payload.customer_id),
        None,
    )
    if not customer and table.get("customer_id"):
        customer = next(
            (item for item in DATASTORE["customers"][TENANT_ID] if item["id"] == table.get("customer_id")),
            None,
        )

    event = add_event(
        TENANT_ID,
        "waiter_call_requested",
        {
            "table_id": payload.table_id,
            "customer_id": customer["id"] if customer else payload.customer_id,
            "customer_name": customer["name"] if customer else "Cliente",
            "reason": payload.reason,
        },
    )
    return {"status": "queued", "event": event}


@router.get("/waiter-calls")
def list_waiter_calls():
    return [
        event
        for event in DATASTORE["events"][TENANT_ID]
        if event["type"] == "waiter_call_requested" and not event["payload"].get("acknowledged")
    ]


@router.post("/waiter-calls/{event_id}/ack")
def acknowledge_waiter_call(event_id: int):
    event = next((item for item in DATASTORE["events"][TENANT_ID] if item["id"] == event_id), None)
    if not event or event["type"] != "waiter_call_requested":
        raise HTTPException(status_code=404, detail="Chamado nao encontrado.")
    event["payload"]["acknowledged"] = True
    event["payload"]["acknowledged_at"] = datetime.now().isoformat(timespec="seconds")
    return {"status": "acknowledged", "event": event}
