from enum import StrEnum

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.store import DATASTORE


class Role(StrEnum):
    WAITER = "garcom"
    CASHIER = "caixa"
    MANAGER = "gerente"
    ADMIN = "admin"


security = HTTPBearer(auto_error=False)


def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de acesso ausente.",
        )

    user = DATASTORE["sessions"].get(credentials.credentials)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de acesso invalido ou expirado.",
        )
    return user


def require_roles(*roles: Role):
    allowed = {role.value for role in roles}

    def dependency(user=Depends(get_current_user)):
        if user["role"] not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Usuario sem permissao para esta acao.",
            )
        return user

    return dependency
