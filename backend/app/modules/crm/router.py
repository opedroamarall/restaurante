from datetime import datetime
from uuid import uuid4

from fastapi import APIRouter, Depends

from app.core.rbac import Role, get_current_user, require_roles
from app.core.store import DATASTORE, TENANT_ID
from app.modules.crm.schemas import CustomerLeadCreate

router = APIRouter(prefix="/crm", tags=["crm"])


@router.post("/leads")
def capture_lead(payload: CustomerLeadCreate):
    tenant_id = TENANT_ID
    customer = {
        "id": f"cust_{uuid4().hex[:8]}",
        "tenant_id": tenant_id,
        "name": payload.name,
        "whatsapp": payload.whatsapp,
        "loyalty_opt_in": payload.loyalty_opt_in,
        "first_seen_at": datetime.now().isoformat(timespec="seconds"),
        "visits": 1,
        "average_ticket": 0.0,
        "favorite_items": [],
    }
    DATASTORE["customers"][tenant_id].append(customer)

    if payload.table_id:
        table = next((item for item in DATASTORE["tables"][tenant_id] if item["id"] == payload.table_id), None)
        if table:
            table["status"] = "occupied"
            table["customer_id"] = customer["id"]

    DATASTORE["events"][tenant_id].insert(
        0,
        {
            "id": len(DATASTORE["events"][tenant_id]) + 1,
            "type": "welcome_whatsapp_queued",
            "payload": {"customer_id": customer["id"], "whatsapp": customer["whatsapp"]},
            "created_at": datetime.now().isoformat(timespec="seconds"),
        },
    )
    return customer


@router.get("/customers")
def list_customers(user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    return DATASTORE["customers"][user["tenant_id"]]


@router.get("/events")
def list_events(user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    return DATASTORE["events"][user["tenant_id"]]


@router.get("/me")
def crm_context(user=Depends(get_current_user)):
    return {"tenant_id": user["tenant_id"], "role": user["role"]}
