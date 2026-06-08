from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException

from app.core.rbac import Role, require_roles
from app.core.store import DATASTORE
from app.modules.menu.schemas import MenuItemCreate, MenuItemUpdate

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
        "description": payload.description or "",
        "image_url": payload.image_url or "",
        "image_crop": payload.image_crop or {"x": 50, "y": 50, "zoom": 1},
        "price": payload.price,
        "active": True,
        "recipe": [ingredient.model_dump() for ingredient in payload.recipe],
    }
    DATASTORE["menu_items"][user["tenant_id"]].append(item)
    return item


@router.patch("/{item_id}")
def update_menu_item(
    item_id: str,
    payload: MenuItemUpdate,
    user=Depends(require_roles(Role.MANAGER, Role.ADMIN)),
):
    item = next((entry for entry in DATASTORE["menu_items"][user["tenant_id"]] if entry["id"] == item_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Produto nao encontrado.")

    updates = payload.model_dump(exclude_unset=True)
    if "recipe" in updates and updates["recipe"] is not None:
        updates["recipe"] = [ingredient.model_dump() for ingredient in payload.recipe or []]
    item.update(updates)
    return item


@router.delete("/{item_id}")
def delete_menu_item(item_id: str, user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    item = next((entry for entry in DATASTORE["menu_items"][user["tenant_id"]] if entry["id"] == item_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Produto nao encontrado.")
    item["active"] = False
    return {"status": "removed", "item": item}
