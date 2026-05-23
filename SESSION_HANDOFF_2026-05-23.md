# Session Handoff - 2026-05-23

Este arquivo resume o estado atual do projeto para continuar exatamente daqui na proxima sessao.

## Estado atual

- Backend: FastAPI (demo em memoria) em `restaurant-saas/backend`
- Frontend: React + Vite em `restaurant-saas/web`
- Fluxo publico de cliente QR implementado em `/cliente?mesa=mesa_2`
- RBAC funcionando para `garcom`, `caixa`, `gerente`, `admin`
- Caixa com formas de pagamento validas e calculo de troco
- Historico de pagamentos no caixa
- Filtro de cardapio para operacao do garcom
- QA automatizado com Playwright implementado e executado com sucesso

## URLs locais

- Frontend: `http://127.0.0.1:5173`
- Cliente QR: `http://127.0.0.1:5173/cliente?mesa=mesa_2`
- Backend API: `http://127.0.0.1:8000`
- Swagger: `http://127.0.0.1:8000/docs`

## Credenciais demo

- `admin@vivamassa.com / admin123`
- `gerente@vivamassa.com / gerente123`
- `garcom@vivamassa.com / garcom123`
- `caixa@vivamassa.com / caixa123`
- `camila@vivamassa.com / camila123`

## Fluxos testados

- Cliente (mobile): cadastro lead + desconto + pedido via QR
- Garcom (mobile): visualizacao KDS + atualizacao de status
- Caixa (desktop): fechamento com metodo valido + troco + historico
- Gerente (desktop): gestao, estoque, eventos e cadastros
- Admin (mobile): gestao e acessos

## Comandos para retomar amanha

### Backend

```powershell
cd C:\Users\Pedro\Downloads\new\restaurant-saas\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

### Frontend

```powershell
cd C:\Users\Pedro\Downloads\new\restaurant-saas\web
npm.cmd run dev -- --host 127.0.0.1 --port 5173
```

### QA automatizado

```powershell
cd C:\Users\Pedro\Downloads\new\restaurant-saas\web
npm.cmd run qa
```

## Arquivos-chave alterados

- `backend/app/main.py`
- `backend/app/modules/orders/router.py`
- `backend/app/modules/orders/schemas.py`
- `backend/app/modules/orders/service.py`
- `backend/app/modules/public/router.py`
- `backend/app/modules/public/schemas.py`
- `backend/app/core/store.py`
- `web/src/main.jsx`
- `web/src/styles.css`
- `web/scripts/qa-playwright.mjs`
- `web/package.json`

## Observacoes importantes

- O banco atual e demo/in-memory: dados podem reiniciar ao reiniciar a API.
- Ainda nao foi migrado para PostgreSQL/Redis.
- Senhas de usuarios demo estao em texto puro apenas para ambiente de prototipo.
