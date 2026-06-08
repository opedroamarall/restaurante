from pydantic import BaseModel, EmailStr

from app.core.rbac import Role


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: Role


class UserUpdate(BaseModel):
    name: str | None = None
    email: EmailStr | None = None
    password: str | None = None
    role: Role | None = None
