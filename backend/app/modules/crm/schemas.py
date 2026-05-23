from pydantic import BaseModel


class CustomerLeadCreate(BaseModel):
    name: str
    whatsapp: str
    table_id: str | None = None
    loyalty_opt_in: bool = True
