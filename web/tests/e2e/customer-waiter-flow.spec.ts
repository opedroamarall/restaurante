import { expect, test } from "@playwright/test";

async function openCustomerViaQr(page: any, tableId: "mesa_1" | "mesa_3" | "mesa_4") {
  await page.goto("http://127.0.0.1:5173/");
  await page.locator("select").first().selectOption(tableId);
  await page.getByRole("link", { name: /Abrir cardapio desta mesa/i }).click();
  await expect(page).toHaveURL(new RegExp(`/cliente\\?mesa=${tableId}$`));
}

async function identifyCustomer(page: any, name: string, phone: string) {
  await page.getByPlaceholder("Seu nome").fill(name);
  await page.getByPlaceholder(/WhatsApp com DDD/i).fill(phone);
  await page.getByRole("button", { name: /Ativar desconto e ver cardapio/i }).click();
  await expect(page.getByText(new RegExp(`Ola,\\s*${name}`, "i"))).toBeVisible();
}

test("fluxo completo cliente e garcom", async ({ browser }) => {
  const bootstrapTeam = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await bootstrapTeam.goto("http://127.0.0.1:5173/equipe");
  await bootstrapTeam.locator("input").first().fill("garcom@vivamassa.com");
  await bootstrapTeam.locator('input[type="password"]').fill("garcom123");
  await bootstrapTeam.getByRole("button", { name: /Entrar/i }).click();
  const bootstrapBell = bootstrapTeam.locator(".waiter-alert-emoji-btn");
  await bootstrapBell.click();
  const bootstrapCalls = bootstrapTeam.locator(".sidebar-alert-popover .list-card");
  const pendingCalls = await bootstrapCalls.count();
  for (let i = 0; i < pendingCalls; i += 1) {
    await bootstrapCalls.first().getByRole("button", { name: /Atender/i }).click();
    await bootstrapTeam.waitForTimeout(180);
  }
  await bootstrapTeam.close();

  const customer1 = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await openCustomerViaQr(customer1, "mesa_1");
  await identifyCustomer(customer1, "Andre", "812349809089");

  await customer1.getByPlaceholder(/Buscar prato/i).fill("suco");
  await expect(customer1.getByText(/Suco Natural de Laranja/i).first()).toBeVisible();
  await customer1.getByRole("button", { name: /^Adicionar$/i }).first().click();
  await customer1.locator(".qty-control .qty-btn").last().click();
  await customer1
    .getByPlaceholder(/Observacoes deste item/i)
    .first()
    .fill("sem acucar");
  await customer1.getByRole("button", { name: /Enviar para cozinha/i }).first().click();
  await expect(customer1.locator(".customer-action-result")).toContainText(/Pedido enviado para a cozinha/i);
  await expect(customer1.getByRole("button", { name: /Enviar para cozinha/i })).toHaveCount(0);

  const customer2 = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await openCustomerViaQr(customer2, "mesa_4");
  await identifyCustomer(customer2, "lucia", "8998989");
  await customer2.getByRole("button", { name: /^Adicionar$/i }).nth(0).click();
  await customer2.getByRole("button", { name: /^Adicionar$/i }).nth(1).click();
  await customer2.getByRole("button", { name: /^Adicionar$/i }).nth(2).click();
  await customer2.getByRole("button", { name: /Chamar garcom/i }).first().click();
  await expect(customer2.locator(".status-pill")).toContainText(/Garcom notificado/i);
  await expect(customer2.getByRole("button", { name: /Chamar novamente/i })).toBeVisible();
  await customer2.getByRole("button", { name: /Enviar para cozinha/i }).first().click();
  await expect(customer2.locator(".customer-action-result")).toContainText(/Pedido enviado para a cozinha/i);
  await expect(customer2.getByRole("button", { name: /Enviar para cozinha/i })).toHaveCount(0);

  const customer3 = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await openCustomerViaQr(customer3, "mesa_3");
  await identifyCustomer(customer3, "caio", "23232332");
  await customer3.getByRole("button", { name: /Chamar garcom/i }).first().click();
  await expect(customer3.locator(".status-pill")).toContainText(/Garcom notificado/i);
  await expect(customer3.getByRole("button", { name: /Chamar novamente/i })).toBeVisible();

  const team = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await team.goto("http://127.0.0.1:5173/equipe");
  await team.locator("input").first().fill("garcom@vivamassa.com");
  await team.locator('input[type="password"]').fill("garcom123");
  await team.getByRole("button", { name: /Entrar/i }).click();

  const bell = team.locator(".waiter-alert-emoji-btn");
  await bell.click();
  const calls = team.locator(".sidebar-alert-popover .list-card");
  await expect(calls).toHaveCount(3);
  await expect(calls.nth(0)).toContainText(/Mesa 3/i);
  await expect(calls.nth(1)).toContainText(/Mesa 4/i);
  await expect(calls.nth(2)).toContainText(/Mesa 1/i);

  const mesa1 = team.locator(".tile", { hasText: "Mesa 1" });
  const mesa3 = team.locator(".tile", { hasText: "Mesa 3" });
  const mesa4 = team.locator(".tile", { hasText: "Mesa 4" });
  await expect(mesa1.locator(".table-status")).toContainText(/occupied/i);
  await expect(mesa3.locator(".table-status")).toContainText(/occupied/i);
  await expect(mesa4.locator(".table-status")).toContainText(/occupied/i);
});
