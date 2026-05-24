from enum import StrEnum

from pydantic import BaseModel, Field


class OrderItemCreate(BaseModel):
    menu_item_id: str
    quantity: int = Field(gt=0)
    notes: str | None = None


class OrderItemUpdate(BaseModel):
    quantity: int | None = Field(default=None, gt=0)
    notes: str | None = None


class OrderCreate(BaseModel):
    table_id: str
    customer_id: str | None = None
    items: list[OrderItemCreate]
    ignore_stock_conflict: bool = False


class PaymentMethod(StrEnum):
    PIX = "pix"
    CREDIT_CARD = "credit_card"
    DEBIT_CARD = "debit_card"
    CASH = "cash"
    MEAL_VOUCHER = "meal_voucher"


class OrderStatus(StrEnum):
    PENDING = "pending"
    PREPARING = "preparing"
    READY = "ready"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"


class CheckoutRequest(BaseModel):
    payment_method: PaymentMethod
    paid_amount: float | None = Field(default=None, gt=0)
    external_reference: str | None = None
