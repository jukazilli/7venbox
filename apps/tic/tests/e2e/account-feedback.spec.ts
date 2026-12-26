import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoA11yViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze();
  const severe = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  expect(
    severe,
    severe.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`).join('\n'),
  ).toEqual([]);
}

test.describe('Tic Phase A: Header V13, Account UI, Ratings T21, Institutional, Handoff & Opt-in Drafts', () => {
  test('header shows Entrar/Criar conta/Blog, footer links legal pages, zero overflow & WCAG 2.2 AA', async ({
    page,
    request,
  }) => {
    const routes = [
      '/',
      '/entrar',
      '/criar-conta',
      '/minhas-atividades',
      '/privacidade',
      '/termos',
    ];

    for (const width of [1280, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      for (const route of routes) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow, `Horizontal overflow on ${route} at ${width}px`).toBe(false);
        if (width === 1280) {
          await expectNoA11yViolations(page);
        }
      }
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page.locator('header').getByRole('link', { name: 'Blog' })).toBeVisible();
    await expect(page.locator('header').getByRole('link', { name: 'Entrar' })).toBeVisible();
    await expect(page.locator('header').getByRole('link', { name: 'Criar conta' })).toBeVisible();
    await expect(page.locator('footer').getByRole('link', { name: 'Privacidade' })).toBeVisible();
    await expect(page.locator('footer').getByRole('link', { name: 'Termos' })).toBeVisible();

    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).toContain('https://tic.satortenet.com/privacidade');
    expect(sitemap).toContain('https://tic.satortenet.com/termos');
    expect(sitemap).not.toContain('/entrar');
    expect(sitemap).not.toContain('/criar-conta');
    expect(sitemap).not.toContain('/minhas-atividades');
  });

  test('account SSO handoff -> save activity -> list -> delete and T21 rating threshold', async ({
    page,
  }) => {
    let authenticated = false;
    const savedActivities: Array<{
      id: string;
      tool_id: string;
      rule_version: string;
      title: string;
      snapshot: Record<string, unknown>;
      created_at: string;
      updated_at: string;
    }> = [];
    let ratingCount = 9;

    await page.route('**/api/v1/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const method = req.method();

      if (url.pathname === '/api/v1/auth/register' && method === 'POST') {
        authenticated = true;
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            user: { id: 'u-1', email: 'teste@satortenet.com', displayName: 'Pessoa Teste' },
          }),
        });
        return;
      }

      if (url.pathname === '/api/v1/auth/session' && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(
            authenticated
              ? {
                  authenticated: true,
                  user: { id: 'u-1', email: 'teste@satortenet.com', displayName: 'Pessoa Teste' },
                }
              : { authenticated: false, user: null },
          ),
        });
        return;
      }

      if (url.pathname === '/api/v1/activities' && method === 'POST') {
        if (!authenticated) {
          await route.fulfill({
            status: 401,
            contentType: 'application/json',
            body: JSON.stringify({ error: 'Autenticação necessária.' }),
          });
          return;
        }
        const body = req.postDataJSON() as {
          toolId: string;
          ruleVersion: string;
          title: string;
          snapshot: Record<string, unknown>;
        };
        const created = {
          id: '11111111-1111-1111-1111-111111111111',
          tool_id: body.toolId,
          rule_version: body.ruleVersion,
          title: body.title,
          snapshot: body.snapshot,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        savedActivities.push(created);
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            activity: { id: created.id, title: created.title, tool_id: created.tool_id },
          }),
        });
        return;
      }

      if (url.pathname === '/api/v1/activities' && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ activities: savedActivities }),
        });
        return;
      }

      if (url.pathname.startsWith('/api/v1/activities/') && method === 'DELETE') {
        const id = url.pathname.slice('/api/v1/activities/'.length);
        const idx = savedActivities.findIndex((item) => item.id === id);
        if (idx >= 0) {
          savedActivities.splice(idx, 1);
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true }),
        });
        return;
      }

      if (url.pathname === '/api/v1/ratings' && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            toolId: 'horas',
            count: ratingCount,
            average: ratingCount >= 10 ? 4.6 : null,
            minPublicCount: 10,
          }),
        });
        return;
      }

      if (url.pathname === '/api/v1/ratings' && method === 'POST') {
        ratingCount = 10;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            summary: {
              toolId: 'horas',
              count: ratingCount,
              average: 4.6,
              minPublicCount: 10,
            },
          }),
        });
        return;
      }

      await route.continue();
    });

    // Verify centralized account handoff on /criar-conta and /entrar (zero local password form)
    await page.goto('/criar-conta');
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Continuar para criar conta' })).toHaveAttribute(
      'href',
      /account\.satortenet\.com\/criar-conta/,
    );

    await page.goto('/entrar');
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Continuar para entrar' })).toHaveAttribute(
      'href',
      /account\.satortenet\.com\/entrar/,
    );
    await expect(page.getByRole('link', { name: 'Esqueci minha senha' })).toHaveAttribute(
      'href',
      /account\.satortenet\.com\/recuperar-senha/,
    );

    // Simulate active host-only session issued after OIDC+PKCE callback
    authenticated = true;

    // Go to Horas, calculate, save activity & submit T21 rating
    await page.goto('/calculadora-de-horas');
    await page.getByRole('button', { name: 'Exemplo de um dia' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('8h 15min');

    await page.getByRole('button', { name: 'Salvar atividade' }).click();
    await page.getByLabel('Nome da atividade').fill('Plantão de teste');
    await page.getByRole('button', { name: 'Salvar na minha conta' }).click();
    await expect(page.getByRole('status')).toContainText('Plantão de teste');

    // Public average must be hidden before 10 ratings, then shown once count reaches 10
    await expect(page.locator('.tic-rating__public')).toHaveCount(0);
    await page.getByRole('button', { name: '5: Excelente' }).click();
    await page.getByLabel(/Comentário privado/).fill('Ótima calculadora.');
    await page.getByRole('button', { name: 'Enviar avaliação' }).click();
    await expect(page.locator('.tic-rating__public')).toContainText('4,6/5 (10 avaliações)');

    // Verify saved activity appears and can be deleted in /minhas-atividades
    await page.goto('/minhas-atividades');
    await expect(page.getByRole('heading', { name: 'Plantão de teste' })).toBeVisible();
    await page.getByRole('button', { name: 'Excluir' }).click();
    await expect(
      page.getByRole('heading', { name: 'Nenhuma atividade salva ainda' }),
    ).toBeVisible();
  });

  test('Dias -> Prazos calendar handoff uses sessionStorage without URL leakage', async ({
    page,
  }) => {
    await page.goto('/contador-de-dias');
    await page.getByRole('button', { name: 'Usar exemplo' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('dias úteis');

    await page
      .getByRole('button', { name: 'Usar este calendário no Planejador de prazos' })
      .click();
    await expect(page).toHaveURL(/\/planejador-de-prazos$/);
    expect(page.url()).not.toContain('2026-12-24');

    const banner = page.getByRole('region', { name: 'Calendário recebido de Dias' });
    await expect(banner).toBeVisible();
    await page.getByRole('button', { name: 'Aplicar calendário vindo de Dias' }).click();
    await expect(page.getByLabel('Quando você pode começar?')).toHaveValue('2026-12-24');
  });

  test('opt-in local draft in Horas: empty before click, persists on reload, clears on delete', async ({
    page,
  }) => {
    await page.goto('/calculadora-de-horas');
    await page.evaluate(() => window.localStorage.clear());
    await page.reload();

    await page.getByRole('button', { name: 'Exemplo de um dia' }).click();
    const beforeSave = await page.evaluate(() => window.localStorage.getItem('tic:draft:horas'));
    expect(beforeSave).toBeNull();

    await page.getByRole('button', { name: 'Salvar rascunho neste dispositivo' }).click();
    const afterSave = await page.evaluate(() => window.localStorage.getItem('tic:draft:horas'));
    expect(afterSave).not.toBeNull();

    await page.reload();
    await expect(page.getByLabel('Entrada')).toHaveValue('');
    await page.getByRole('button', { name: 'Restaurar rascunho salvo' }).click();
    await expect(page.getByLabel('Entrada')).toHaveValue('08:30');
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('8h 15min');

    await page.getByRole('button', { name: 'Apagar rascunho' }).click();
    const afterDelete = await page.evaluate(() => window.localStorage.getItem('tic:draft:horas'));
    expect(afterDelete).toBeNull();
  });
});
