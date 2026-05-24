from pydantic import BaseModel, Field

from app.modules.orders.schemas import OrderItemCreate


class PublicOrderCreate(BaseModel):
    table_id: str
    customer_id: str
    items: list[OrderItemCreate] = Field(min_length=1)


class WaiterCallCreate(BaseModel):
    table_id: str
    customer_id: str
    reason: str = "assistencia"
