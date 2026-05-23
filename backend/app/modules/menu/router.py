from uuid import uuid4

from fastapi import APIRouter, Depends

from app.core.rbac import Role, require_roles
from app.core.store import DATASTORE
from app.modules.menu.schemas import MenuItemCreate

router = APIRouter(prefix="/menu", tags=["menu"])


@router.get("")
def list_menu(user=Depends(require_roles(Role.WAITER, Role.CASHIER, Role.MANAGER, Role.ADMIN))):
    return [item for item in DATASTORE["menu_items"][user["tenant_id"]] if item["active"]]


@router.post("")
def create_menu_item(payload: MenuItemCreate, user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    item = {
        "id": f"item_{uuid4().hex[:8]}",
        "name": payload.name,
        "category": payload.category,
        "price": payload.price,
        "active": True,
        "recipe": [ingredient.model_dump() for ingredient in payload.recipe],
    }
    DATASTORE["menu_items"][user["tenant_id"]].append(item)
    return item
