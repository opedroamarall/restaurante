from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException

from app.core.rbac import Role, require_roles
from app.core.store import DATASTORE
from app.modules.users.schemas import UserCreate, UserUpdate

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


@router.patch("/{user_id}")
def update_user(user_id: str, payload: UserUpdate, user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    target = next(
        (candidate for candidate in DATASTORE["users"] if candidate["id"] == user_id and candidate["tenant_id"] == user["tenant_id"]),
        None,
    )
    if not target:
        raise HTTPException(status_code=404, detail="Usuario nao encontrado.")

    updates = payload.model_dump(exclude_unset=True)
    if "email" in updates:
        email_exists = any(
            candidate["id"] != user_id and candidate["email"] == updates["email"]
            for candidate in DATASTORE["users"]
        )
        if email_exists:
            raise HTTPException(status_code=409, detail="Ja existe um usuario com este e-mail.")
    if "role" in updates and updates["role"] is not None:
        updates["role"] = updates["role"].value

    target.update({key: value for key, value in updates.items() if value is not None})
    return public_user(target)


@router.delete("/{user_id}")
def delete_user(user_id: str, user=Depends(require_roles(Role.MANAGER, Role.ADMIN))):
    if user_id == user["id"]:
        raise HTTPException(status_code=400, detail="Voce nao pode remover o proprio usuario logado.")

    target = next(
        (candidate for candidate in DATASTORE["users"] if candidate["id"] == user_id and candidate["tenant_id"] == user["tenant_id"]),
        None,
    )
    if not target:
        raise HTTPException(status_code=404, detail="Usuario nao encontrado.")

    DATASTORE["users"].remove(target)
    DATASTORE["sessions"] = {
        token: session_user_id
        for token, session_user_id in DATASTORE["sessions"].items()
        if session_user_id != user_id
    }
    return {"status": "removed", "user": public_user(target)}
