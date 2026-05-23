from fastapi import APIRouter, Depends

from app.core.rbac import Role, require_roles
from app.core.store import DATASTORE

router = APIRouter(prefix="/tenants", tags=["tenants"])


@router.get("/me")
def current_tenant(user=Depends(require_roles(Role.WAITER, Role.CASHIER, Role.MANAGER, Role.ADMIN))):
    return DATASTORE["tenants"][user["tenant_id"]]
