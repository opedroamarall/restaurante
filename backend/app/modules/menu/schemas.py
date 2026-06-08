from pydantic import BaseModel, Field


class RecipeIngredient(BaseModel):
    ingredient_id: str
    quantity: float = Field(gt=0)


class MenuItemCreate(BaseModel):
    name: str
    category: str
    description: str | None = None
    image_url: str | None = None
    image_crop: dict | None = None
    price: float = Field(gt=0)
    recipe: list[RecipeIngredient] = []


class MenuItemUpdate(BaseModel):
    name: str | None = None
    category: str | None = None
    description: str | None = None
    image_url: str | None = None
    image_crop: dict | None = None
    price: float | None = Field(default=None, gt=0)
    active: bool | None = None
    recipe: list[RecipeIngredient] | None = None
