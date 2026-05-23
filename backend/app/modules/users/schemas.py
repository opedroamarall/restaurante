from pydantic import BaseModel, EmailStr

from app.core.rbac import Role


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: Role
