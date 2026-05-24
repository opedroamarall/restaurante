from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException

from app.core.rbac import Role, require_roles
from app.core.store import DATASTORE

router = APIRouter(prefix="/inventory", tags=["inventory"])


@router.get("")
def list_inventory(user=Depends(require_roles(Role.WAITER, Role.MANAGER, Role.ADMIN))):
    return DATASTORE["inventory"][user["tenant_id"]]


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
