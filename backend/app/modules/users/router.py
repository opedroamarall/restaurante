from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException

from app.core.rbac import Role, require_roles
from app.core.store import DATASTORE
from app.modules.users.schemas import UserCreate

router = APIRouter(prefix="/users", tags=["users"])


def public_user(user: dict):
    return {key: value for key, value in user.items() if key != "password"}


@router.get("")
def list_users(user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    return [
        public_user(candidate)
        for candidate in DATASTORE["users"]
        if candidate["tenant_id"] == user["tenant_id"]
    ]


@router.post("")
def create_user(payload: UserCreate, user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    email_exists = any(candidate["email"] == payload.email for candidate in DATASTORE["users"])
    if email_exists:
        raise HTTPException(status_code=409, detail="Ja existe um usuario com este e-mail.")

    created = {
        "id": f"usr_{uuid4().hex[:8]}",
        "tenant_id": user["tenant_id"],
        "name": payload.name,
        "email": payload.email,
        "password": payload.password,
        "role": payload.role.value,
    }
    DATASTORE["users"].append(created)
    return public_user(created)
