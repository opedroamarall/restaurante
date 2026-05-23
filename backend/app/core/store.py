from datetime import datetime, timedelta


TENANT_ID = "rest_viva_massa"

DATASTORE = {
    "tenants": {
        TENANT_ID: {
            "id": TENANT_ID,
            "name": "Viva Massa Cantina",
            "plan": "premium",
            "timezone": "America/Sao_Paulo",
        }
    },
    "users": [
        {
            "id": "usr_admin",
            "tenant_id": TENANT_ID,
            "name": "Admin Viva Massa",
            "email": "admin@vivamassa.com",
            "password": "admin123",
            "role": "admin",
        },
        {
            "id": "usr_waiter",
            "tenant_id": TENANT_ID,
            "name": "Bruno Almeida",
            "email": "garcom@vivamassa.com",
            "password": "garcom123",
            "role": "garcom",
        },
        {
            "id": "usr_waiter_2",
            "tenant_id": TENANT_ID,
            "name": "Camila Rocha",
            "email": "camila@vivamassa.com",
            "password": "camila123",
            "role": "garcom",
        },
        {
            "id": "usr_kitchen",
            "tenant_id": TENANT_ID,
            "name": "Rafael Cozinha",
            "email": "cozinha@vivamassa.com",
            "password": "cozinha123",
            "role": "gerente",
        },
        {
            "id": "usr_cashier",
            "tenant_id": TENANT_ID,
            "name": "Mariana Caixa",
            "email": "caixa@vivamassa.com",
            "password": "caixa123",
            "role": "caixa",
        },
        {
            "id": "usr_manager",
            "tenant_id": TENANT_ID,
            "name": "Luciana Gerente",
            "email": "gerente@vivamassa.com",
            "password": "gerente123",
            "role": "gerente",
        },
    ],
    "sessions": {},
    "tables": {
        TENANT_ID: [
            {"id": "mesa_1", "number": 1, "status": "available", "customer_id": None},
            {"id": "mesa_2", "number": 2, "status": "available", "customer_id": None},
            {"id": "mesa_3", "number": 3, "status": "available", "customer_id": None},
            {"id": "mesa_4", "number": 4, "status": "available", "customer_id": None},
        ]
    },
    "menu_items": {
        TENANT_ID: [
            {
                "id": "item_lasanha",
                "name": "Lasanha a Bolonhesa",
                "category": "Massas",
                "price": 45.90,
                "active": True,
                "recipe": [{"ingredient_id": "ing_massa", "quantity": 0.2}, {"ingredient_id": "ing_molho", "quantity": 0.15}],
            },
            {
                "id": "item_alfredo",
                "name": "Fettuccine Alfredo",
                "category": "Massas",
                "price": 49.90,
                "active": True,
                "recipe": [{"ingredient_id": "ing_massa", "quantity": 0.2}, {"ingredient_id": "ing_parmesao", "quantity": 0.08}],
            },
            {
                "id": "item_suco",
                "name": "Suco Natural de Laranja",
                "category": "Bebidas",
                "price": 9.90,
                "active": True,
                "recipe": [{"ingredient_id": "ing_laranja", "quantity": 0.4}],
            },
            {
                "id": "item_margherita",
                "name": "Pizza Margherita",
                "category": "Pizzas",
                "price": 39.90,
                "active": True,
                "recipe": [{"ingredient_id": "ing_massa", "quantity": 0.25}, {"ingredient_id": "ing_mucarela", "quantity": 0.18}],
            },
            {
                "id": "item_pudim",
                "name": "Pudim de Leite Condensado",
                "category": "Sobremesas",
                "price": 14.90,
                "active": True,
                "recipe": [{"ingredient_id": "ing_leite_condensado", "quantity": 0.12}],
            },
        ]
    },
    "inventory": {
        TENANT_ID: [
            {"id": "ing_massa", "name": "Massa fresca", "unit": "kg", "stock": 8.0, "critical_level": 2.0, "expires_at": (datetime.now() + timedelta(days=6)).date().isoformat(), "supplier_id": "sup_1"},
            {"id": "ing_molho", "name": "Molho bolonhesa", "unit": "kg", "stock": 4.0, "critical_level": 1.5, "expires_at": (datetime.now() + timedelta(days=3)).date().isoformat(), "supplier_id": "sup_1"},
            {"id": "ing_parmesao", "name": "Queijo parmesao", "unit": "kg", "stock": 1.0, "critical_level": 0.8, "expires_at": (datetime.now() + timedelta(days=12)).date().isoformat(), "supplier_id": "sup_2"},
            {"id": "ing_laranja", "name": "Laranja", "unit": "kg", "stock": 3.0, "critical_level": 2.0, "expires_at": (datetime.now() + timedelta(days=2)).date().isoformat(), "supplier_id": "sup_3"},
            {"id": "ing_mucarela", "name": "Mucarela", "unit": "kg", "stock": 5.0, "critical_level": 1.0, "expires_at": (datetime.now() + timedelta(days=8)).date().isoformat(), "supplier_id": "sup_2"},
            {"id": "ing_leite_condensado", "name": "Leite condensado", "unit": "kg", "stock": 2.4, "critical_level": 0.6, "expires_at": (datetime.now() + timedelta(days=30)).date().isoformat(), "supplier_id": "sup_2"},
        ]
    },
    "suppliers": {
        TENANT_ID: [
            {"id": "sup_1", "name": "Distribuidora Italia", "whatsapp": "+5511999990001", "email": "compras@italia.example"},
            {"id": "sup_2", "name": "Laticinios Serra", "whatsapp": "+5511999990002", "email": "vendas@serra.example"},
            {"id": "sup_3", "name": "Hortifruti Verde", "whatsapp": "+5511999990003", "email": "pedido@verde.example"},
        ]
    },
    "customers": {TENANT_ID: []},
    "orders": {TENANT_ID: []},
    "payments": {TENANT_ID: []},
    "events": {TENANT_ID: []},
}
