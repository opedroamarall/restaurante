# Restaurant SaaS Backend

Base inicial do ecossistema SaaS para restaurantes.

## Rodando localmente

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Depois acesse:

- API: http://127.0.0.1:8000
- Documentacao Swagger: http://127.0.0.1:8000/docs

## Login demo

- Admin: `admin@vivamassa.com` / `admin123`
- Garcom: `garcom@vivamassa.com` / `garcom123`
- Caixa: `caixa@vivamassa.com` / `caixa123`
