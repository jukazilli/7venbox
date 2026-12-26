import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoA11yViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze();
  const severe = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  expect(severe).toEqual([]);
}

test.describe('satortenet account (OTP, Forgot Password, Dashboard, WCAG 2.2 AA)', () => {
  test('renders login, register OTP flow, forgot password OTP flow and passes axe + responsive checks', async ({
    page,
  }) => {
    await page.route('**/api/v1/**', async (route) => {
      const url = route.request().url();
      const method = route.request().method();

      if (url.endsWith('/api/v1/auth/register') && method === 'POST') {
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, requiresVerification: true, email: 'ana@exemplo.com' }),
        });
        return;
      }
      if (url.endsWith('/api/v1/auth/verify-email') && method === 'POST') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            user: {
              id: 'u-1',
              email: 'ana@exemplo.com',
              emailVerified: true,
              displayName: 'Ana Silva',
            },
          }),
        });
        return;
      }
      if (url.endsWith('/api/v1/auth/forgot-password') && method === 'POST') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, message: 'Código enviado.' }),
        });
        return;
      }
      if (url.endsWith('/api/v1/auth/reset-password') && method === 'POST') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true }),
        });
        return;
      }
      if (url.endsWith('/api/v1/auth/session')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ authenticated: false, user: null }),
        });
        return;
      }
      if (url.endsWith('/api/v1/auth/session') && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ authenticated: false, user: null }),
        });
        return;
      }
      await route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/entrar');
    await expect(page.getByRole('heading', { name: 'Entrar na sua conta' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Esqueci minha senha' })).toBeVisible();
    await expectNoA11yViolations(page);

    // Register -> OTP step -> validate
    await page.goto('/criar-conta');
    await page.getByLabel('Nome').fill('Ana Silva');
    await page.getByLabel('E-mail').fill('ana@exemplo.com');
    await page.getByLabel('Senha').fill('Forte!2026#Sat');
    await page.getByRole('button', { name: 'Criar conta e enviar código' }).click();
    await expect(page.getByRole('heading', { name: 'Confirme seu e-mail' })).toBeVisible();
    await page.getByLabel('Código de verificação').fill('123456');
    await expectNoA11yViolations(page);

    // Forgot password -> OTP step -> reset done
    await page.goto('/recuperar-senha');
    await page.getByLabel('E-mail').fill('ana@exemplo.com');
    await page.getByRole('button', { name: 'Enviar código de recuperação' }).click();
    await expect(page.getByRole('heading', { name: 'Definir nova senha' })).toBeVisible();
    await page.getByLabel('Código de recuperação').fill('654321');
    await page.getByLabel('Nova senha', { exact: true }).fill('NovaForte!2026#');
    await page.getByRole('button', { name: 'Redefinir senha' }).click();
    await expect(page.getByRole('heading', { name: 'Senha atualizada' })).toBeVisible();

    // Mobile overflow checks (360px, 320px)
    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 740 });
      await page.goto('/entrar');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow).toBe(false);
    }
  });

  test('redirects authenticated user to dashboard and auto-completes SSO when params are present', async ({
    page,
  }) => {
    let ssoAuthorizeCalled = false;
    await page.route('**/api/v1/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          authenticated: true,
          user: {
            id: 'u1',
            email: 'ana@exemplo.com',
            emailVerified: true,
            displayName: 'Ana Silva',
          },
        }),
      });
    });
    await page.route('**/api/v1/account/integrations', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ catalog: [], grants: [] }),
      });
    });
    await page.route('**/api/v1/sso/authorize', async (route) => {
      ssoAuthorizeCalled = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ redirectUrl: 'http://127.0.0.1:4327/?sso_ok=1' }),
      });
    });

    await page.goto('/entrar');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Olá, Ana Silva' })).toBeVisible();

    const challenge = 'c'.repeat(43);
    await page.goto(
      `/entrar?client_id=tic&redirect_uri=${encodeURIComponent('https://tic.satortenet.com/api/v1/auth/sso/callback')}&code_challenge=${challenge}&state=state_12345678`,
    );
    await expect(page).toHaveURL(/\?sso_ok=1$/);
    expect(ssoAuthorizeCalled).toBe(true);
  });
});
