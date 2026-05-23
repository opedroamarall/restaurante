# Arquitetura Inicial

## Principios

- Multi-tenant desde o primeiro dia: todo dado operacional pertence a um restaurante.
- RBAC explicito: garcom, caixa, gerente e admin possuem permissoes diferentes.
- Modulos isolados por dominio para facilitar evolucao para PostgreSQL, Redis e filas.
- Integracoes externas entram por eventos internos antes de chamar APIs reais.

## Modulos

- `auth`: login demo, sessao e identidade do usuario.
- `tenants`: contexto do restaurante atual.
- `tables`: mesas e status operacional.
- `menu`: cardapio e ficha tecnica basica.
- `orders`: pedidos, KDS, checkout e baixa de estoque.
- `inventory`: estoque critico, compras sugeridas e prevencao de perdas.
- `crm`: captura de leads, clientes e eventos de automacao.

## Proximas trocas tecnicas

- Substituir `core/store.py` por PostgreSQL com SQLAlchemy ou SQLModel.
- Substituir sessoes em memoria por JWT assinado.
- Publicar eventos em Redis Streams ou fila de jobs.
- Conectar WhatsApp, NFC-e e pagamentos por adaptadores em `integrations`.
