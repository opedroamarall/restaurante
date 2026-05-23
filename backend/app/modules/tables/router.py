from fastapi import APIRouter, Depends, HTTPException

from app.core.rbac import Role, require_roles
from app.core.store import DATASTORE

router = APIRouter(prefix="/tables", tags=["tables"])


@router.get("")
def list_tables(user=Depends(require_roles(Role.WAITER, Role.CASHIER, Role.MANAGER, Role.ADMIN))):
    return DATASTORE["tables"][user["tenant_id"]]


@router.post("/{table_id}/status")
def update_table_status(
    table_id: str,
    status: str,
    user=Depends(require_roles(Role.WAITER, Role.CASHIER, Role.MANAGER, Role.ADMIN)),
):
    table = next((item for item in DATASTORE["tables"][user["tenant_id"]] if item["id"] == table_id), None)
    if not table:
        raise HTTPException(status_code=404, detail="Mesa nao encontrada.")
    table["status"] = status
    return table
