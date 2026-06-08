from datetime import date, datetime, timedelta
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.rbac import Role, require_roles
from app.core.store import DATASTORE

router = APIRouter(prefix="/inventory", tags=["inventory"])


class SupplierPayload(BaseModel):
    name: str
    whatsapp: str
    email: str


class IngredientPayload(BaseModel):
    name: str
    unit: str
    stock: float
    critical_level: float
    expires_at: str
    supplier_id: str | None = None


@router.get("")
def list_inventory(user=Depends(require_roles(Role.WAITER, Role.MANAGER, Role.ADMIN))):
    return DATASTORE["inventory"][user["tenant_id"]]


@router.post("/ingredients")
def create_ingredient(payload: IngredientPayload, user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    tenant_id = user["tenant_id"]
    ingredient = {
        "id": f"ing_{uuid4().hex[:8]}",
        **payload.model_dump(),
    }
    DATASTORE["inventory"][tenant_id].append(ingredient)
    return ingredient


@router.patch("/ingredients/{ingredient_id}")
def update_ingredient(ingredient_id: str, payload: IngredientPayload, user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    ingredient = next((item for item in DATASTORE["inventory"][user["tenant_id"]] if item["id"] == ingredient_id), None)
    if not ingredient:
        raise HTTPException(status_code=404, detail="Insumo nao encontrado.")
    ingredient.update(payload.model_dump())
    return ingredient


@router.delete("/ingredients/{ingredient_id}")
def delete_ingredient(ingredient_id: str, user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    tenant_id = user["tenant_id"]
    ingredient = next((item for item in DATASTORE["inventory"][tenant_id] if item["id"] == ingredient_id), None)
    if not ingredient:
        raise HTTPException(status_code=404, detail="Insumo nao encontrado.")

    in_recipe = any(
        recipe_item.get("ingredient_id") == ingredient_id
        for menu_item in DATASTORE["menu_items"][tenant_id]
        if menu_item.get("active", True)
        for recipe_item in menu_item.get("recipe", [])
    )
    if in_recipe:
        raise HTTPException(status_code=400, detail="Insumo usado em ficha tecnica de produto. Remova o vinculo antes de excluir.")

    DATASTORE["inventory"][tenant_id].remove(ingredient)
    return {"status": "removed", "ingredient": ingredient}


@router.get("/suppliers")
def list_suppliers(user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    return DATASTORE["suppliers"][user["tenant_id"]]


@router.post("/suppliers")
def create_supplier(payload: SupplierPayload, user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    tenant_id = user["tenant_id"]
    supplier = {
        "id": f"sup_{uuid4().hex[:8]}",
        "name": payload.name,
        "whatsapp": payload.whatsapp,
        "email": payload.email,
    }
    DATASTORE["suppliers"][tenant_id].append(supplier)
    return supplier


@router.patch("/suppliers/{supplier_id}")
def update_supplier(supplier_id: str, payload: SupplierPayload, user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    supplier = next((item for item in DATASTORE["suppliers"][user["tenant_id"]] if item["id"] == supplier_id), None)
    if not supplier:
        raise HTTPException(status_code=404, detail="Fornecedor nao encontrado.")

    supplier.update(payload.model_dump())
    return supplier


@router.delete("/suppliers/{supplier_id}")
def delete_supplier(supplier_id: str, user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    tenant_id = user["tenant_id"]
    supplier = next((item for item in DATASTORE["suppliers"][tenant_id] if item["id"] == supplier_id), None)
    if not supplier:
        raise HTTPException(status_code=404, detail="Fornecedor nao encontrado.")

    in_use = any(item.get("supplier_id") == supplier_id for item in DATASTORE["inventory"][tenant_id])
    if in_use:
        raise HTTPException(status_code=400, detail="Fornecedor vinculado a insumos. Edite os insumos antes de remover.")

    DATASTORE["suppliers"][tenant_id].remove(supplier)
    return {"status": "removed", "supplier": supplier}


@router.get("/critical")
def critical_inventory(user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    return [
        item
        for item in DATASTORE["inventory"][user["tenant_id"]]
        if item["stock"] <= item["critical_level"]
    ]


@router.get("/loss-prevention")
def loss_prevention(user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    limit = date.today() + timedelta(days=5)
    expiring = [
        item
        for item in DATASTORE["inventory"][user["tenant_id"]]
        if datetime.fromisoformat(item["expires_at"]).date() <= limit
    ]
    suggestions = [
        {
            "ingredient_id": item["id"],
            "ingredient": item["name"],
            "expires_at": item["expires_at"],
            "promotion_suggestion": f"Criar promocao relampago usando {item['name']}.",
        }
        for item in expiring
    ]
    return suggestions


@router.post("/{ingredient_id}/purchase-suggestion")
def purchase_suggestion(ingredient_id: str, user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    tenant_id = user["tenant_id"]
    ingredient = next((item for item in DATASTORE["inventory"][tenant_id] if item["id"] == ingredient_id), None)
    if not ingredient:
        raise HTTPException(status_code=404, detail="Insumo nao encontrado.")

    supplier = next(
        (item for item in DATASTORE["suppliers"][tenant_id] if item["id"] == ingredient["supplier_id"]),
        None,
    )
    return {
        "ingredient": ingredient,
        "supplier": supplier,
        "suggested_quantity": max(ingredient["critical_level"] * 4 - ingredient["stock"], ingredient["critical_level"]),
        "message_preview": f"Solicitar reposicao de {ingredient['name']} para {supplier['name']}.",
    }
