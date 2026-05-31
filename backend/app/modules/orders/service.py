from datetime import datetime
from uuid import uuid4

from fastapi import HTTPException

from app.core.store import DATASTORE


def get_table(tenant_id: str, table_id: str):
    return next((table for table in DATASTORE["tables"][tenant_id] if table["id"] == table_id), None)


def get_menu_item(tenant_id: str, item_id: str):
    return next((item for item in DATASTORE["menu_items"][tenant_id] if item["id"] == item_id), None)


def get_ingredient(tenant_id: str, ingredient_id: str):
    return next((ingredient for ingredient in DATASTORE["inventory"][tenant_id] if ingredient["id"] == ingredient_id), None)


def subtract_inventory_for_order(tenant_id: str, items: list[dict], ignore_stock_conflict: bool = False):
    alerts = []
    required_by_ingredient = {}
    shortages = []

    for order_item in items:
        if order_item.get("custom_name") and order_item.get("custom_unit_price"):
            continue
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
            shortages.append(
                (
                    ingredient,
                    required_quantity,
                ),
            )

    if shortages and not ignore_stock_conflict:
        first_ingredient, first_required = shortages[0]
        raise HTTPException(
            status_code=409,
            detail=(
                f"Estoque insuficiente para {first_ingredient['name']}: "
                f"disponivel {first_ingredient['stock']} {first_ingredient['unit']}, "
                f"necessario {round(first_required, 3)} {first_ingredient['unit']}."
            ),
        )

    for ingredient_id, required_quantity in required_by_ingredient.items():
        ingredient = get_ingredient(tenant_id, ingredient_id)
        if ingredient["stock"] < required_quantity and ignore_stock_conflict:
            alerts.append(
                {
                    "type": "stock_conflict_ignored",
                    "message": (
                        f"Conflito de estoque ignorado para {ingredient['name']}: "
                        f"disponivel {ingredient['stock']} {ingredient['unit']}, "
                        f"necessario {round(required_quantity, 3)} {ingredient['unit']}."
                    ),
                    "ingredient_id": ingredient["id"],
                }
            )
            continue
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
        if order_item.get("custom_name") and order_item.get("custom_unit_price"):
            subtotal = float(order_item["custom_unit_price"]) * order_item["quantity"]
            total += subtotal
            lines.append(
                {
                    "line_id": f"line_{uuid4().hex[:10]}",
                    "menu_item_id": order_item["menu_item_id"],
                    "name": order_item["custom_name"],
                    "quantity": order_item["quantity"],
                    "notes": order_item.get("notes"),
                    "unit_price": round(float(order_item["custom_unit_price"]), 2),
                    "subtotal": round(subtotal, 2),
                    "is_custom": True,
                }
            )
            continue
        menu_item = get_menu_item(tenant_id, order_item["menu_item_id"])
        if not menu_item:
            raise HTTPException(status_code=404, detail=f"Item {order_item['menu_item_id']} nao encontrado.")
        subtotal = menu_item["price"] * order_item["quantity"]
        total += subtotal
        lines.append(
            {
                "line_id": f"line_{uuid4().hex[:10]}",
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
