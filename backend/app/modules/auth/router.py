from uuid import uuid4

from fastapi import APIRouter, HTTPException, status

from app.core.store import DATASTORE
from app.modules.auth.schemas import LoginRequest, LoginResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest):
    user = next(
        (
            candidate
            for candidate in DATASTORE["users"]
            if candidate["email"] == payload.email and candidate["password"] == payload.password
        ),
        None,
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha invalidos.",
        )

    token = f"demo_{uuid4().hex}"
    public_user = {key: value for key, value in user.items() if key != "password"}
    DATASTORE["sessions"][token] = public_user
    return {"access_token": token, "user": public_user}
