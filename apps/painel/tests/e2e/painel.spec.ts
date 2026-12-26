import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR =
  process.env.PLAYWRIGHT_SCREENSHOT_DIR ?? path.join(process.cwd(), 'test-results', 'screenshots');

function ensureScreenshotDir(): void {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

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

async function expectNoEmDashInVisibleUi(page: Page): Promise<void> {
  const text = await page.evaluate(() => document.body.innerText);
  expect(text).not.toContain('\u2014');
  expect(text).not.toContain('\u2013');
}

test.describe('Painel Administrativo (R18 UX, Security, XSS, WCAG 2.2 AA)', () => {
  test('login screen is fail-closed, responsive, R18 clean and WCAG 2.2 AA compliant', async ({
    page,
    request,
  }) => {
    await page.route('**/api/v1/admin/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ authenticated: false, admin: null, authMode: 'owner_session' }),
      });
    });

    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain('Disallow: /');

    for (const width of [1280, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'Acesso administrativo' })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `Horizontal overflow at ${width}px`).toBe(false);
      await expectNoEmDashInVisibleUi(page);
      if (width === 1280) {
        await expectNoA11yViolations(page);
      }
    }
  });

  test('full editorial flow: login, import markdown with XSS guard, diff, approve, schedule, ratings, MCP token & audit', async ({
    page,
  }) => {
    let authenticated = false;
    let articleStatus = 'draft';
    let revStatus = 'draft';
    let revBody = 'Texto original.';
    const tokens: Array<{
      id: string;
      label: string;
      client_name: string;
      scopes: string[];
      allowed_products: string[];
      expires_at: string;
      revoked_at: string | null;
      last_used_at: string | null;
      created_at: string;
    }> = [];
    const schedules: Array<{
      id: string;
      revision_id: string;
      publish_at_utc: string;
      display_timezone: string;
      status: string;
      last_error: string | null;
    }> = [];
    const ratings = [
      {
        id: 'r-1',
        product_id: 'tic',
        tool_id: 'horas',
        value: 5,
        comment: 'Muito útil para fechar a semana.',
        status: 'active',
        created_at: '2026-12-25T12:00:00.000Z',
      },
    ];
    const moderatedUsers = [
      {
        id: 'u-admin',
        email: 'owner@exemplo.test',
        display_name: 'Owner Teste',
        email_verified: true,
        status: 'active',
        blocked_at: null,
        blocked_reason: null,
        created_at: '2026-12-20T12:00:00.000Z',
        last_login_at: '2026-12-26T12:00:00.000Z',
        admin_role: 'owner',
        active_sessions_count: 1,
        active_products: ['painel'],
        saved_activities_count: 0,
        active_entitlements: [] as string[],
      },
      {
        id: 'u-member',
        email: 'membro@exemplo.test',
        display_name: 'Membro Teste',
        email_verified: false,
        status: 'active',
        blocked_at: null,
        blocked_reason: null as string | null,
        created_at: '2026-12-25T12:00:00.000Z',
        last_login_at: '2026-12-25T13:00:00.000Z',
        admin_role: null,
        active_sessions_count: 1,
        active_products: ['tic'],
        saved_activities_count: 3,
        active_entitlements: [] as string[],
      },
    ];

    await page.route('**/api/v1/admin/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const method = req.method();

      if (url.pathname === '/api/v1/admin/session' && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(
            authenticated
              ? {
                  authenticated: true,
                  authMode: 'owner_session',
                  admin: {
                    userId: 'u-admin',
                    email: 'owner@exemplo.test',
                    displayName: 'Owner Teste',
                    role: 'owner',
                  },
                }
              : { authenticated: false, admin: null, authMode: 'owner_session' },
          ),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/login' && method === 'POST') {
        authenticated = true;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            admin: {
              userId: 'u-admin',
              email: 'owner@exemplo.test',
              displayName: 'Owner Teste',
              role: 'owner',
            },
          }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/overview') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            productId: 'tic',
            articles: { total: 1, byStatus: { [articleStatus]: 1 } },
            scheduledCount: schedules.filter((s) => s.status === 'scheduled').length,
            activeRatingsCount: ratings.filter((r) => r.status === 'active').length,
            mediaAssetsCount: 0,
            ecosystemMetrics: {
              totalUsers: 2,
              verifiedUsers: 1,
              unverifiedUsers: 1,
              blockedUsers: 0,
              newUsers7d: 2,
              newUsers30d: 2,
              activeSessionsTotal: 1,
              activeSessionsByProduct: { account: 1 },
              savedActivitiesTotal: 3,
              savedActivitiesByTool: { horas: 3 },
              activeSharedResults: 1,
            },
            externalAnalytics: {
              searchConsole: null,
              bingWebmaster: null,
              cloudflareWebAnalytics: null,
              adSense: null,
            },
          }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/articles' && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            articles: [
              {
                id: 'art-1',
                product_id: 'tic',
                slug: 'guia-teste-xss',
                category: 'Horas',
                cta_href: '/calculadora-de-horas',
                cta_label: 'Abrir calculadora',
                status: articleStatus,
                revision_number: 2,
                title: 'Guia de teste seguro',
                revision_status: revStatus,
                ai_assisted: false,
                next_publish_at_utc: schedules[0]?.publish_at_utc ?? null,
                updated_at: '2026-12-25T12:00:00.000Z',
              },
            ],
          }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/articles' && method === 'POST') {
        const body = req.postDataJSON() as { importMarkdown?: string };
        revBody = body.importMarkdown ?? 'Importado';
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ articleId: 'art-1', revisionId: 'rev-2', slug: 'guia-teste-xss' }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/articles/art-1' && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            article: {
              id: 'art-1',
              product_id: 'tic',
              slug: 'guia-teste-xss',
              category: 'Horas',
              cta_href: '/calculadora-de-horas',
              cta_label: 'Abrir calculadora',
              status: articleStatus,
              current_revision_id: 'rev-2',
            },
            revisions: [
              {
                id: 'rev-2',
                revision_number: 2,
                status: revStatus,
                title: 'Guia de teste seguro',
                seo_description: 'Descrição SEO completa para validar checklist editorial.',
                excerpt: 'Resumo',
                markdown_body: revBody,
                sources: [
                  {
                    label: 'Planalto',
                    url: 'https://www.planalto.gov.br/',
                    checkedAt: '2026-12-25',
                  },
                ],
                author_name: 'Redação Tic',
                reviewer_name: null,
                ai_assisted: false,
                cover_media_slug: null,
                cover_alt: 'Ilustração descritiva válida para capa.',
                cover_rights: 'Original',
                content_sha256: '0'.repeat(64),
                approved_at: null,
                created_at: '2026-12-25T12:00:00.000Z',
              },
              {
                id: 'rev-1',
                revision_number: 1,
                status: 'superseded',
                title: 'Guia antigo',
                seo_description: 'Descrição SEO antiga.',
                excerpt: 'Resumo antigo',
                markdown_body: 'Linha antiga preservada.',
                sources: [],
                author_name: 'Redação Tic',
                reviewer_name: null,
                ai_assisted: false,
                cover_media_slug: null,
                cover_alt: 'Ilustração antiga.',
                cover_rights: 'Original',
                content_sha256: '1'.repeat(64),
                approved_at: null,
                created_at: '2026-12-24T12:00:00.000Z',
              },
            ],
            schedules,
          }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/articles/art-1/approve' && method === 'POST') {
        articleStatus = 'approved';
        revStatus = 'approved';
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, revisionId: 'rev-2' }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/articles/art-1/schedule' && method === 'POST') {
        articleStatus = 'scheduled';
        schedules.push({
          id: 'sch-1',
          revision_id: 'rev-2',
          publish_at_utc: '2027-01-15T12:00:00.000Z',
          display_timezone: 'America/Sao_Paulo',
          status: 'scheduled',
          last_error: null,
        });
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            scheduleId: 'sch-1',
            publishAtUtcIso: '2027-01-15T12:00:00.000Z',
          }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/ratings' && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ratings }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/ratings/r-1/moderate' && method === 'POST') {
        if (ratings[0]) ratings[0].status = 'removed_policy';
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, status: 'removed_policy' }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/mcp-tokens' && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ tokens }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/mcp-tokens' && method === 'POST') {
        tokens.push({
          id: 'tok-1',
          label: 'Redação Teste',
          client_name: 'ChatGPT Editorial',
          scopes: ['editorial:read', 'draft:write', 'draft:submit'],
          allowed_products: ['tic'],
          expires_at: '2027-01-24T12:00:00.000Z',
          revoked_at: null,
          last_used_at: null,
          created_at: '2026-12-25T12:00:00.000Z',
        });
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'tok-1',
            label: 'Redação Teste',
            tokenOnce: 'st_mcp_example_token_once',
            scopes: ['editorial:read', 'draft:write', 'draft:submit'],
            allowedProducts: ['tic'],
            expiresAt: '2027-01-24T12:00:00.000Z',
          }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/mcp-tokens/tok-1/revoke' && method === 'POST') {
        if (tokens[0]) tokens[0].revoked_at = '2026-12-25T12:05:00.000Z';
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/audit' && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            logs: [
              {
                id: 'log-1',
                product_id: 'tic',
                actor_type: 'human_admin',
                actor_id: 'u-admin',
                action: 'approve_revision',
                target_type: 'revision',
                target_id: 'rev-2',
                outcome: 'allowed',
                created_at: '2026-12-25T12:00:00.000Z',
              },
            ],
          }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/users' && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            summary: {
              totalUsers: 2,
              verifiedUsers: 1,
              unverifiedUsers: 1,
              blockedUsers: moderatedUsers[1]?.status === 'blocked' ? 1 : 0,
              newUsers7d: 2,
              newUsers30d: 2,
              activeSessionsTotal: moderatedUsers.reduce(
                (acc, u) => acc + u.active_sessions_count,
                0,
              ),
            },
            total: moderatedUsers.length,
            limit: 50,
            offset: 0,
            users: moderatedUsers,
          }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/users/u-member/block' && method === 'POST') {
        const body = req.postDataJSON() as { reason?: string };
        if (moderatedUsers[1]) {
          moderatedUsers[1].status = 'blocked';
          moderatedUsers[1].blocked_reason = body.reason ?? null;
          moderatedUsers[1].active_sessions_count = 0;
          moderatedUsers[1].active_products = [];
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, status: 'blocked', revokedSessions: 1 }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/users/u-member/unblock' && method === 'POST') {
        if (moderatedUsers[1]) {
          moderatedUsers[1].status = 'active';
          moderatedUsers[1].blocked_reason = null;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, status: 'active' }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/users/u-member/revoke-sessions' && method === 'POST') {
        if (moderatedUsers[1]) {
          moderatedUsers[1].active_sessions_count = 0;
          moderatedUsers[1].active_products = [];
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, revokedSessions: 1 }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/users/u-member/entitlements/grant' && method === 'POST') {
        if (moderatedUsers[1]) {
          moderatedUsers[1].active_entitlements = ['myfitpenpal'];
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, productId: 'myfitpenpal', status: 'active' }),
        });
        return;
      }

      if (
        url.pathname === '/api/v1/admin/users/u-member/entitlements/revoke' &&
        method === 'POST'
      ) {
        if (moderatedUsers[1]) {
          moderatedUsers[1].active_entitlements = [];
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            productId: 'myfitpenpal',
            status: 'revoked',
            revokedSessions: 0,
          }),
        });
        return;
      }

      if (url.pathname === '/api/v1/admin/webhooks' && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            webhooks: [
              {
                id: 'wh-1',
                provider: 'kiwify',
                event_type: 'order_approved',
                order_id: 'ord_999',
                subscription_id: null,
                customer_email: 'membro@exemplo.test',
                signature_valid: true,
                outcome: 'processed',
                processed_at: '2026-12-26T15:00:00.000Z',
              },
            ],
          }),
        });
        return;
      }

      await route.continue();
    });

    ensureScreenshotDir();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.getByLabel('E-mail').fill('owner@exemplo.test');
    await page.getByLabel('Senha').fill('SenhaTeste123');
    await page.getByRole('button', { name: 'Entrar no painel' }).click();

    await expect(page.getByRole('heading', { name: 'Visão geral (Tic)' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Contas e uso do ecossistema' })).toBeVisible();
    await expectNoA11yViolations(page);
    await expectNoEmDashInVisibleUi(page);

    // Users moderation view: list -> Detalhes modal -> block/unblock & MyFitPenPal switch
    await page.getByRole('button', { name: 'Usuários', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Usuários' })).toBeVisible();
    await expect(page.getByText('membro@exemplo.test')).toBeVisible();
    await expectNoA11yViolations(page);
    await expectNoEmDashInVisibleUi(page);

    await page
      .locator('tr', { hasText: 'membro@exemplo.test' })
      .getByRole('button', { name: 'Detalhes' })
      .click();
    const dialog = page.getByRole('dialog', { name: 'Detalhes do Usuário' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Acesso aos Aplicativos')).toBeVisible();
    await expectNoA11yViolations(page);

    await dialog.getByRole('button', { name: 'Bloquear conta' }).click();
    await dialog.getByLabel('Motivo do bloqueio (opcional)').fill('Abuso automatizado');
    await dialog.getByRole('button', { name: 'Confirmar bloqueio' }).click();
    await expect(page.getByRole('status')).toContainText('bloqueada');
    await expect(dialog.getByText('Bloqueado', { exact: true })).toBeVisible();

    await dialog.getByRole('button', { name: 'Desbloquear conta' }).click();
    await expect(page.getByRole('status')).toContainText('desbloqueada');

    await dialog.getByRole('switch', { name: 'Acesso ao MyFitPenPal' }).click();
    await dialog.getByRole('button', { name: 'Salvar alterações' }).click();
    await expect(page.getByRole('status')).toContainText('Alterações salvas');

    await page
      .locator('tr', { hasText: 'membro@exemplo.test' })
      .getByRole('button', { name: 'Detalhes' })
      .click();
    await expect(
      page.getByRole('dialog').getByRole('switch', { name: 'Acesso ao MyFitPenPal' }),
    ).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('dialog').getByRole('switch', { name: 'Acesso ao MyFitPenPal' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Salvar alterações' }).click();
    await expect(page.getByRole('status')).toContainText('Alterações salvas');

    await page.getByRole('button', { name: 'Visão geral', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Visão geral (Tic)' })).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'painel-overview-desktop.png'),
      fullPage: true,
    });

    // Articles list (Ghost CMS full-width list view)
    await page.getByRole('button', { name: 'Artigos', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Artigos \(/ })).toBeVisible();
    await expectNoA11yViolations(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'painel-articles-list-desktop.png'),
      fullPage: true,
    });

    // Import Markdown containing hostile <script> tag and verify preview escapes it
    await page.getByRole('button', { name: 'Importar Markdown' }).click();
    await page
      .getByLabel('Conteúdo Markdown')
      .fill(
        '---\ntitle: "Guia de teste seguro"\n---\n## Seção\nTexto <script>alert(1)</script> seguro.',
      );
    await page.getByRole('button', { name: 'Importar como rascunho' }).click();

    const preview = page.getByLabel('Prévia sanitizada no layout editorial');
    await expect(preview).toBeVisible();
    await expect(preview).toContainText('<script>alert(1)</script>');
    expect(await preview.locator('script').count()).toBe(0);

    // Focused editor view (auto-growing textarea, zero inner scroll trap)
    await page.getByRole('button', { name: 'Editar' }).click();
    await expect(page.getByLabel('Corpo em Markdown')).toBeVisible();
    await expectNoA11yViolations(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'painel-editor-desktop.png'),
      fullPage: true,
    });

    // Check revision diff tab
    await page.getByRole('button', { name: 'Comparar revisões' }).click();
    await expect(page.locator('.pn-diff')).toContainText('Linha antiga preservada.');

    // Complete checklist -> Approve -> Schedule in America/Sao_Paulo
    await page.getByRole('button', { name: 'Revisão e agenda' }).click();
    await page.getByLabel('Fontes oficiais conferidas e datadas').check();
    await page.getByLabel('Capa e texto alternativo revisados').check();
    await page.getByLabel('CTA aponta para ferramenta ativa').check();
    await page.getByLabel('Título, slug e descrição SEO conferidos').check();
    await page.getByLabel('Exemplos e afirmações revisados por humano').check();
    await page.getByRole('button', { name: 'Aprovar revisão' }).click();
    await expect(page.getByRole('heading', { name: /Agendar publicação/ })).toBeVisible();
    await page.getByRole('button', { name: 'Agendar publicação' }).click();
    await expect(page.getByRole('status')).toContainText('America/Sao_Paulo');

    // Back to list button works cleanly
    await page.getByRole('button', { name: 'Voltar para artigos' }).click();
    await expect(page.getByRole('heading', { name: /Artigos \(/ })).toBeVisible();

    // Ratings triage
    await page.getByRole('button', { name: 'Avaliações' }).click();
    await expect(page.getByText('Muito útil para fechar a semana.')).toBeVisible();
    await page.getByRole('button', { name: 'Ocultar' }).click();
    await expect(page.getByText('Removida')).toBeVisible();

    // MCP tokens create -> one-time display -> revoke
    await page.getByRole('button', { name: 'Tokens MCP' }).click();
    await page.getByLabel('Rótulo do token').fill('Redação Teste');
    await page.getByRole('button', { name: 'Gerar token MCP' }).click();
    await expect(page.getByRole('status')).toContainText('st_mcp_example_token_once');
    await page.getByRole('button', { name: 'Revogar' }).click();
    await expect(page.getByText('Revogado')).toBeVisible();

    // Audit log & Kiwify webhooks
    await page.getByRole('button', { name: 'Auditoria' }).click();
    await expect(page.getByText('approve_revision')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Webhooks Kiwify/ })).toBeVisible();
    await expect(page.getByText('ord_999')).toBeVisible();
    await expectNoEmDashInVisibleUi(page);

    // Mobile responsive check (360px, zero overflow, stacked responsive table)
    await page.setViewportSize({ width: 360, height: 780 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(mobileOverflow, 'Horizontal overflow on mobile audit table').toBe(false);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'painel-mobile.png'),
      fullPage: true,
    });
  });
});
