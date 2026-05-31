from enum import StrEnum

from pydantic import BaseModel, Field


class OrderItemCreate(BaseModel):
    menu_item_id: str
    quantity: int = Field(gt=0)
    notes: str | None = None
    custom_name: str | None = None
    custom_unit_price: float | None = Field(default=None, gt=0)


class OrderItemUpdate(BaseModel):
    quantity: int | None = Field(default=None, gt=0)
    notes: str | None = None


class OrderChargeUpdate(BaseModel):
    waiter_discount_percent: float = Field(default=0, ge=0, le=100)
    waiter_service_fee_percent: float = Field(default=0, ge=0, le=100)


class OrderCreate(BaseModel):
    table_id: str
    customer_id: str | None = None
    items: list[OrderItemCreate]
    ignore_stock_conflict: bool = False
    waiter_discount_percent: float = Field(default=0, ge=0, le=100)
    waiter_service_fee_percent: float = Field(default=0, ge=0, le=100)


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
    discount_percent: float = Field(default=0, ge=0, le=100)
    service_fee_percent: float = Field(default=0, ge=0, le=100)
    allow_partial: bool = False
    split_people: int | None = Field(default=None, ge=2, le=30)
    external_reference: str | None = None
