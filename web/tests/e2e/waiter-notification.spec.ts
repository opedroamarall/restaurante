import { expect, test } from "@playwright/test";

test("cliente chama garcom e garcom recebe notificacao", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const team = await context.newPage();

  await team.goto("http://127.0.0.1:5173/equipe");
  await team.locator("input").first().fill("garcom@vivamassa.com");
  await team.locator('input[type="password"]').fill("garcom123");
  await team.getByRole("button", { name: /Entrar/i }).click();
  await team.waitForTimeout(1200);

  const customer = await context.newPage();
  await customer.goto("http://127.0.0.1:5173/cliente?mesa=mesa_3");

  const nameInput = customer.locator('input[placeholder="Seu nome"]');
  if (await nameInput.count()) {
    await nameInput.fill("Teste E2E Cliente TS");
    await customer.locator('input[placeholder*="WhatsApp"]').fill("5511977776666");
    const openMenuBtn = customer.getByRole("button", { name: /Ativar desconto|Acessar|ver cardapio/i });
    if (await openMenuBtn.count()) await openMenuBtn.first().click();
    await customer.waitForTimeout(900);
  }

  await customer.getByRole("button", { name: /Chamar garcom|Chamar novamente/i }).first().click();
  await team.waitForTimeout(4500);

  await expect(team.locator(".notice")).toContainText(/Mesa\s*3 chamou o garcom/i);
  await expect(team.locator(".waiter-alert-emoji-btn.is-active")).toBeVisible();
  await expect(team.locator(".sidebar-alert-popover")).toBeVisible();
});
