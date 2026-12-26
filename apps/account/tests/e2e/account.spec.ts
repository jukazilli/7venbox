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

  test('redirects authenticated user to dashboard, renders mockup UI with initials & toggles integrations', async ({
    page,
  }) => {
    let ssoAuthorizeCalled = false;
    let displayName = 'Ana Silva';
    let grants: Array<{
      id: string;
      source_product: string;
      target_product: string;
      scopes: string[];
      purpose: string;
      granted_at: string;
    }> = [];

    const catalog = [
      {
        sourceProduct: 'tic',
        targetProduct: 'festi',
        scope: 'schedule-hours:read',
        purpose: 'Enviar horas e prazos calculados',
        available: true,
      },
      {
        sourceProduct: 'recipme',
        targetProduct: 'myfitpenpal',
        scope: 'recipe-nutrition:read',
        purpose: 'Enviar resumo nutricional de receitas',
        available: false,
      },
    ];

    let entitlements: Array<{
      id: string;
      product_id: string;
      provider: 'kiwify' | 'manual';
      external_order_id: string | null;
      external_subscription_id: string | null;
      status: 'active' | 'past_due' | 'revoked' | 'expired';
      granted_at: string;
      expires_at: string | null;
      revoked_at: string | null;
      revoked_reason: string | null;
    }> = [];

    await page.route('**/api/v1/account/entitlements', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ entitlements }),
      });
    });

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
            displayName,
          },
        }),
      });
    });

    await page.route('**/api/v1/account/profile', async (route) => {
      const body = route.request().postDataJSON() as { displayName: string };
      displayName = body.displayName;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            id: 'u1',
            email: 'ana@exemplo.com',
            emailVerified: true,
            displayName,
          },
        }),
      });
    });

    await page.route('**/api/v1/account/integrations', async (route) => {
      if (route.request().method() === 'POST') {
        grants = [
          {
            id: 'g-1',
            source_product: 'tic',
            target_product: 'festi',
            scopes: ['schedule-hours:read'],
            purpose: 'Enviar horas e prazos calculados',
            granted_at: '2026-12-26T15:00:00.000Z',
          },
        ];
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, id: 'g-1' }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ catalog, grants }),
      });
    });

    await page.route('**/api/v1/account/integrations/g-1', async (route) => {
      grants = [];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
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

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/entrar');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Visão Geral' })).toBeVisible();
    await expect(page.locator('.acc-avatar')).toHaveText('AS');
    await expect(page.getByText('E-mail verificado')).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);

    // 3 app cards visible
    await expect(page.getByRole('heading', { name: 'Tic', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Portal satortenet' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'MyFitPenPal' })).toBeVisible();

    // No em-dash in visible UI
    const visibleText = await page.evaluate(() => document.body.innerText);
    expect(visibleText).not.toContain('\u2014');
    await expectNoA11yViolations(page);

    // Toggle Tic integration switch on and off
    const festiSwitch = page.getByRole('switch', { name: 'Integração Festi' });
    await expect(festiSwitch).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('#tic-integrations-panel')).toContainText('Desativado');
    await festiSwitch.click();
    await expect(festiSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('#tic-integrations-panel')).toContainText('Ativado');
    await festiSwitch.click();
    await expect(festiSwitch).toHaveAttribute('aria-checked', 'false');

    // Capture desktop screenshot for visual verification
    await page.screenshot({
      path: 'test-results/account-dashboard-desktop.png',
      fullPage: true,
    });

    // Navigate via "Editar perfil" -> Dados Pessoais & save name
    await page.getByRole('button', { name: 'Editar perfil' }).click();
    await expect(page.getByRole('heading', { name: 'Dados Pessoais' })).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
    await expect(page.getByText('Não utilizamos fotos de perfil.')).toBeVisible();
    await page.getByLabel('Nome de exibição').fill('Maria Souza');
    await expect(page.locator('.acc-avatar--lg')).toHaveText('MS');
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    await expect(page.getByRole('status')).toContainText('Perfil atualizado.');
    await expectNoA11yViolations(page);

    // Navigate remaining sidebar sections
    await page.getByRole('button', { name: 'Meus Aplicativos' }).click();
    await expect(page.getByRole('heading', { name: 'Meus Aplicativos' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Integrações entre aplicativos' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Segurança e Login' }).click();
    await expect(page.getByRole('heading', { name: 'Segurança e Login' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sair de todos os dispositivos' })).toBeVisible();

    await page.getByRole('button', { name: 'Assinaturas' }).click();
    await expect(page.getByRole('heading', { name: 'Nenhuma licença paga ativa' })).toBeVisible();

    // Reload with active MyFitPenPal entitlement and verify card + Assinaturas
    entitlements = [
      {
        id: 'ent-1',
        product_id: 'myfitpenpal',
        provider: 'kiwify',
        external_order_id: 'ord_1',
        external_subscription_id: null,
        status: 'active',
        granted_at: '2026-12-26T15:00:00.000Z',
        expires_at: null,
        revoked_at: null,
        revoked_reason: null,
      },
    ];
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Abrir MyFitPenPal' })).toBeVisible();
    await page.getByRole('button', { name: 'Assinaturas' }).click();
    await expect(page.getByText('Origem: Kiwify')).toBeVisible();
    await expectNoA11yViolations(page);

    // Responsive mobile overflow checks (360px, 320px) on dashboard
    await page.getByRole('button', { name: 'Visão Geral' }).click();
    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 780 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow, `Horizontal overflow at ${width}px`).toBe(false);
    }

    // SSO auto-completion when query params are present
    const challenge = 'c'.repeat(43);
    await page.goto(
      `/entrar?client_id=tic&redirect_uri=${encodeURIComponent('https://tic.satortenet.com/api/v1/auth/sso/callback')}&code_challenge=${challenge}&state=state_12345678`,
    );
    await expect(page).toHaveURL(/\?sso_ok=1$/);
    expect(ssoAuthorizeCalled).toBe(true);

    // Email prefill on /recuperar-senha?email=...
    await page.unroute('**/api/v1/auth/session');
    await page.route('**/api/v1/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ authenticated: false, user: null }),
      });
    });
    await page.goto('/recuperar-senha?email=comprador%40exemplo.com');
    await expect(page.getByLabel('E-mail')).toHaveValue('comprador@exemplo.com');
  });
});
