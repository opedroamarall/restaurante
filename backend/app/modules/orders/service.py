from datetime import datetime

from fastapi import HTTPException

from app.core.store import DATASTORE


def get_table(tenant_id: str, table_id: str):
    return next((table for table in DATASTORE["tables"][tenant_id] if table["id"] == table_id), None)


def get_menu_item(tenant_id: str, item_id: str):
    return next((item for item in DATASTORE["menu_items"][tenant_id] if item["id"] == item_id), None)


def get_ingredient(tenant_id: str, ingredient_id: str):
    return next((ingredient for ingredient in DATASTORE["inventory"][tenant_id] if ingredient["id"] == ingredient_id), None)


def subtract_inventory_for_order(tenant_id: str, items: list[dict]):
    alerts = []
    required_by_ingredient = {}

    for order_item in items:
        menu_item = get_menu_item(tenant_id, order_item["menu_item_id"])
        if not menu_item:
            raise HTTPException(status_code=404, detail=f"Item {order_item['menu_item_id']} nao encontrado.")

        for recipe_item in menu_item["recipe"]:
            ingredient = get_ingredient(tenant_id, recipe_item["ingredient_id"])
            if not ingredient:
                raise HTTPException(status_code=404, detail=f"Insumo {recipe_item['ingredient_id']} nao encontrado.")
            required_by_ingredient[ingredient["id"]] = required_by_ingredient.get(ingredient["id"], 0) + (
                recipe_item["quantity"] * order_item["quantity"]
            )

    for ingredient_id, required_quantity in required_by_ingredient.items():
        ingredient = get_ingredient(tenant_id, ingredient_id)
        if ingredient["stock"] < required_quantity:
            raise HTTPException(
                status_code=409,
                detail=(
                    f"Estoque insuficiente para {ingredient['name']}: "
                    f"disponivel {ingredient['stock']} {ingredient['unit']}, "
                    f"necessario {round(required_quantity, 3)} {ingredient['unit']}."
                ),
            )

    for ingredient_id, required_quantity in required_by_ingredient.items():
        ingredient = get_ingredient(tenant_id, ingredient_id)
        ingredient["stock"] = round(ingredient["stock"] - required_quantity, 3)
        if ingredient["stock"] <= ingredient["critical_level"]:
            alerts.append(
                {
                    "type": "critical_stock",
                    "message": f"Estoque critico: {ingredient['name']} esta com {ingredient['stock']} {ingredient['unit']}.",
                    "ingredient_id": ingredient["id"],
                }
            )
    return alerts


def build_order_lines(tenant_id: str, items: list[dict]):
    lines = []
    total = 0.0
    for order_item in items:
        menu_item = get_menu_item(tenant_id, order_item["menu_item_id"])
        if not menu_item:
            raise HTTPException(status_code=404, detail=f"Item {order_item['menu_item_id']} nao encontrado.")
        subtotal = menu_item["price"] * order_item["quantity"]
        total += subtotal
        lines.append(
            {
                "menu_item_id": menu_item["id"],
                "name": menu_item["name"],
                "quantity": order_item["quantity"],
                "notes": order_item.get("notes"),
                "unit_price": menu_item["price"],
                "subtotal": round(subtotal, 2),
            }
        )
    return lines, round(total, 2)


def add_event(tenant_id: str, event_type: str, payload: dict):
    event = {
        "id": len(DATASTORE["events"][tenant_id]) + 1,
        "type": event_type,
        "payload": payload,
        "created_at": datetime.now().isoformat(timespec="seconds"),
    }
    DATASTORE["events"][tenant_id].insert(0, event)
    return event
