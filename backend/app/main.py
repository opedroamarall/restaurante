from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.modules.auth.router import router as auth_router
from app.modules.crm.router import router as crm_router
from app.modules.inventory.router import router as inventory_router
from app.modules.menu.router import router as menu_router
from app.modules.orders.router import router as orders_router
from app.modules.public.router import router as public_router
from app.modules.tables.router import router as tables_router
from app.modules.tenants.router import router as tenants_router
from app.modules.users.router import router as users_router

app = FastAPI(
    title="Restaurant SaaS API",
    version="0.1.0",
    description="MVP multi-tenant para gestao de restaurantes, comandas, estoque e CRM.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["system"])
def health_check():
    return {"status": "ok"}


app.include_router(auth_router)
app.include_router(public_router)
app.include_router(tenants_router)
app.include_router(users_router)
app.include_router(tables_router)
app.include_router(menu_router)
app.include_router(orders_router)
app.include_router(inventory_router)
app.include_router(crm_router)
