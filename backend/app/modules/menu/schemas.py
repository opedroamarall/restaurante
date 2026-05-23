from pydantic import BaseModel, Field


class RecipeIngredient(BaseModel):
    ingredient_id: str
    quantity: float = Field(gt=0)


class MenuItemCreate(BaseModel):
    name: str
    category: str
    price: float = Field(gt=0)
    recipe: list[RecipeIngredient] = []
