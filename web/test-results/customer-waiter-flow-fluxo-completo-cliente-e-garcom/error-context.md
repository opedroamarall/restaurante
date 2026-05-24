# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: customer-waiter-flow.spec.ts >> fluxo completo cliente e garcom
- Location: tests\e2e\customer-waiter-flow.spec.ts:17:1

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: locator('.sidebar-alert-popover .list-card').nth(1)
Expected pattern: /Mesa 4/i
Received string:  "Mesa 3Atender"
Timeout: 5000ms

Call log:
  - Expect "toContainText" with timeout 5000ms
  - waiting for locator('.sidebar-alert-popover .list-card').nth(1)
    14 × locator resolved to <article class="list-card">…</article>
       - unexpected value "Mesa 3Atender"

```

```yaml
- article:
  - strong: Mesa 3
  - button "Atender"
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | 
  3  | async function openCustomerViaQr(page: any, tableId: "mesa_1" | "mesa_3" | "mesa_4") {
  4  |   await page.goto("http://127.0.0.1:5173/");
  5  |   await page.locator("select").first().selectOption(tableId);
  6  |   await page.getByRole("link", { name: /Abrir cardapio desta mesa/i }).click();
  7  |   await expect(page).toHaveURL(new RegExp(`/cliente\\?mesa=${tableId}$`));
  8  | }
  9  | 
  10 | async function identifyCustomer(page: any, name: string, phone: string) {
  11 |   await page.getByPlaceholder("Seu nome").fill(name);
  12 |   await page.getByPlaceholder(/WhatsApp com DDD/i).fill(phone);
  13 |   await page.getByRole("button", { name: /Ativar desconto e ver cardapio/i }).click();
  14 |   await expect(page.getByText(new RegExp(`Ola,\\s*${name}`, "i"))).toBeVisible();
  15 | }
  16 | 
  17 | test("fluxo completo cliente e garcom", async ({ browser }) => {
  18 |   const bootstrapTeam = await browser.newPage({ viewport: { width: 390, height: 844 } });
  19 |   await bootstrapTeam.goto("http://127.0.0.1:5173/equipe");
  20 |   await bootstrapTeam.locator("input").first().fill("garcom@vivamassa.com");
  21 |   await bootstrapTeam.locator('input[type="password"]').fill("garcom123");
  22 |   await bootstrapTeam.getByRole("button", { name: /Entrar/i }).click();
  23 |   const bootstrapBell = bootstrapTeam.locator(".waiter-alert-emoji-btn");
  24 |   await bootstrapBell.click();
  25 |   const bootstrapCalls = bootstrapTeam.locator(".sidebar-alert-popover .list-card");
  26 |   const pendingCalls = await bootstrapCalls.count();
  27 |   for (let i = 0; i < pendingCalls; i += 1) {
  28 |     await bootstrapCalls.first().getByRole("button", { name: /Atender/i }).click();
  29 |     await bootstrapTeam.waitForTimeout(180);
  30 |   }
  31 |   await bootstrapTeam.close();
  32 | 
  33 |   const customer1 = await browser.newPage({ viewport: { width: 390, height: 844 } });
  34 |   await openCustomerViaQr(customer1, "mesa_1");
  35 |   await identifyCustomer(customer1, "Andre", "812349809089");
  36 | 
  37 |   await customer1.getByPlaceholder(/Buscar prato/i).fill("suco");
  38 |   await expect(customer1.getByText(/Suco Natural de Laranja/i).first()).toBeVisible();
  39 |   await customer1.getByRole("button", { name: /^Adicionar$/i }).first().click();
  40 |   await customer1.locator(".qty-control .qty-btn").last().click();
  41 |   await customer1
  42 |     .getByPlaceholder(/Observacoes deste item/i)
  43 |     .first()
  44 |     .fill("sem acucar");
  45 |   await customer1.getByRole("button", { name: /Enviar para cozinha/i }).first().click();
  46 |   await expect(customer1.locator(".customer-action-result")).toContainText(/Pedido enviado para a cozinha/i);
  47 |   await expect(customer1.getByRole("button", { name: /Enviar para cozinha/i })).toHaveCount(0);
  48 | 
  49 |   const customer2 = await browser.newPage({ viewport: { width: 390, height: 844 } });
  50 |   await openCustomerViaQr(customer2, "mesa_4");
  51 |   await identifyCustomer(customer2, "lucia", "8998989");
  52 |   await customer2.getByRole("button", { name: /^Adicionar$/i }).nth(0).click();
  53 |   await customer2.getByRole("button", { name: /^Adicionar$/i }).nth(1).click();
  54 |   await customer2.getByRole("button", { name: /^Adicionar$/i }).nth(2).click();
  55 |   await customer2.getByRole("button", { name: /Chamar garcom/i }).first().click();
  56 |   await expect(customer2.locator(".status-pill")).toContainText(/Garcom notificado/i);
  57 |   await expect(customer2.getByRole("button", { name: /Chamar novamente/i })).toBeVisible();
  58 |   await customer2.getByRole("button", { name: /Enviar para cozinha/i }).first().click();
  59 |   await expect(customer2.locator(".customer-action-result")).toContainText(/Pedido enviado para a cozinha/i);
  60 |   await expect(customer2.getByRole("button", { name: /Enviar para cozinha/i })).toHaveCount(0);
  61 | 
  62 |   const customer3 = await browser.newPage({ viewport: { width: 390, height: 844 } });
  63 |   await openCustomerViaQr(customer3, "mesa_3");
  64 |   await identifyCustomer(customer3, "caio", "23232332");
  65 |   await customer3.getByRole("button", { name: /Chamar garcom/i }).first().click();
  66 |   await expect(customer3.locator(".status-pill")).toContainText(/Garcom notificado/i);
  67 |   await expect(customer3.getByRole("button", { name: /Chamar novamente/i })).toBeVisible();
  68 | 
  69 |   const team = await browser.newPage({ viewport: { width: 390, height: 844 } });
  70 |   await team.goto("http://127.0.0.1:5173/equipe");
  71 |   await team.locator("input").first().fill("garcom@vivamassa.com");
  72 |   await team.locator('input[type="password"]').fill("garcom123");
  73 |   await team.getByRole("button", { name: /Entrar/i }).click();
  74 | 
  75 |   const bell = team.locator(".waiter-alert-emoji-btn");
  76 |   await bell.click();
  77 |   const calls = team.locator(".sidebar-alert-popover .list-card");
  78 |   await expect(calls).toHaveCount(3);
  79 |   await expect(calls.nth(0)).toContainText(/Mesa 3/i);
> 80 |   await expect(calls.nth(1)).toContainText(/Mesa 4/i);
     |                              ^ Error: expect(locator).toContainText(expected) failed
  81 |   await expect(calls.nth(2)).toContainText(/Mesa 1/i);
  82 | 
  83 |   const mesa1 = team.locator(".tile", { hasText: "Mesa 1" });
  84 |   const mesa3 = team.locator(".tile", { hasText: "Mesa 3" });
  85 |   const mesa4 = team.locator(".tile", { hasText: "Mesa 4" });
  86 |   await expect(mesa1.locator(".table-status")).toContainText(/occupied/i);
  87 |   await expect(mesa3.locator(".table-status")).toContainText(/occupied/i);
  88 |   await expect(mesa4.locator(".table-status")).toContainText(/occupied/i);
  89 | });
  90 | 
```