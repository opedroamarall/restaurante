import { chromium } from "playwright";

const BASE = "http://127.0.0.1:5173";

async function login(page, email, password) {
  await page.goto(BASE);
  await page.getByLabel("Login").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: /Entrar/i }).click();
  await page.waitForSelector(".app-shell");
}

async function screenshot(page, name) {
  await page.screenshot({ path: `qa-screenshots/${name}.png`, fullPage: true });
}

const browser = await chromium.launch({ headless: true });

try {
  const customer = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const customerPage = await customer.newPage();
  await customerPage.goto(`${BASE}/cliente?mesa=mesa_2`);
  await customerPage.getByPlaceholder("Seu nome").fill("Cliente Playwright");
  await customerPage.getByPlaceholder("WhatsApp com DDD").fill("11977776666");
  await customerPage.getByRole("button", { name: /Ativar desconto/i }).click();
  await customerPage.waitForSelector("text=Cardapio");
  await customerPage.getByPlaceholder("Buscar prato ou bebida").fill("Lasanha");
  await customerPage.getByRole("button", { name: "Adicionar" }).first().click();
  await customerPage.getByRole("button", { name: /Enviar para cozinha/i }).click();
  await customerPage.waitForSelector("text=Pedido enviado para a cozinha.");
  await screenshot(customerPage, "01-cliente-qr-mobile");
  await customer.close();

  const waiter = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const waiterPage = await waiter.newPage();
  await login(waiterPage, "garcom@vivamassa.com", "garcom123");
  await waiterPage.waitForSelector("text=Cozinha KDS");
  await screenshot(waiterPage, "02-garcom-mobile-operacao");
  const prepare = waiterPage.getByRole("button", { name: /Preparar/i }).first();
  if (await prepare.isVisible()) {
    await prepare.click();
    await waiterPage.waitForTimeout(300);
  }
  const ready = waiterPage.getByRole("button", { name: /Pronto/i }).first();
  if (await ready.isVisible()) {
    await ready.click();
    await waiterPage.waitForTimeout(300);
  }
  await screenshot(waiterPage, "03-garcom-mobile-status");
  await waiter.close();

  const cashier = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const cashierPage = await cashier.newPage();
  await login(cashierPage, "caixa@vivamassa.com", "caixa123");
  await cashierPage.getByRole("button", { name: /Caixa/i }).click();
  await cashierPage.waitForSelector("text=Fechamento de contas");
  await cashierPage.locator(".payment-box select").first().selectOption("cash");
  await cashierPage.locator(".payment-box input").first().fill("100");
  await cashierPage.waitForSelector("text=Troco:");
  await screenshot(cashierPage, "04-caixa-desktop-troco");
  await cashierPage.getByRole("button", { name: /Confirmar/i }).first().click();
  await cashierPage.waitForSelector("text=Pagamento aprovado");
  await screenshot(cashierPage, "05-caixa-desktop-historico");
  await cashier.close();

  const manager = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const managerPage = await manager.newPage();
  await login(managerPage, "gerente@vivamassa.com", "gerente123");
  await managerPage.getByRole("button", { name: /Gestao/i }).click();
  await managerPage.waitForSelector("text=Estoque e suprimentos");
  await screenshot(managerPage, "06-gerente-desktop-gestao");
  await managerPage.getByRole("button", { name: /Cadastros/i }).click();
  await managerPage.waitForSelector("text=Funcionarios e permissoes");
  await screenshot(managerPage, "07-gerente-desktop-cadastros");
  await manager.close();

  const admin = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const adminPage = await admin.newPage();
  await login(adminPage, "admin@vivamassa.com", "admin123");
  await adminPage.getByRole("button", { name: /Gestao/i }).click();
  await adminPage.waitForSelector("text=Acessos de gerente/admin");
  await screenshot(adminPage, "08-admin-mobile-gestao");
  await admin.close();

  console.log("QA navigation OK");
} finally {
  await browser.close();
}
