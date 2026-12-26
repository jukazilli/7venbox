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

test.describe('Satortenet Hub V12 Fidelity, Launcher & Account Flow (WCAG 2.2 AA)', () => {
  test('renders V12 hero, 25-tile SATOR board, Produtos dropdown, auth links, squircle cards, black footer wordmark and 0 severe axe violations', async ({
    page,
    request,
  }) => {
    ensureScreenshotDir();
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Hero + SATOR 25-tile 3D cube board
    await expect(
      page.getByRole('heading', { level: 1, name: 'Muitas ferramentas. Um só lugar.' }),
    ).toBeVisible();
    await expect(page.locator('.board .t')).toHaveCount(25);
    await expect(page.getByRole('button', { name: 'Pausar animação' })).toBeVisible();
    await page.getByRole('button', { name: 'Pausar animação' }).click();
    await expect(page.getByRole('button', { name: 'Retomar animação' })).toBeVisible();

    // Header auth links + Produtos dropdown
    await expect(page.getByRole('banner').getByRole('link', { name: 'Entrar' })).toBeVisible();
    await expect(page.getByRole('banner').getByRole('link', { name: 'Criar conta' })).toBeVisible();
    await page.getByRole('button', { name: 'Produtos' }).click();
    await expect(page.locator('#menu')).toBeVisible();
    await expect(page.locator('#menu a[data-menu="tic"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#menu')).toBeHidden();

    // Tools section + zero decorative stars (R18 UX12)
    await expect(
      page.getByRole('heading', { level: 2, name: 'Conheça nossas ferramentas' }),
    ).toBeVisible();
    await expect(page.locator('.stars')).toHaveCount(0);
    await expect(page.locator('#featured .tool')).toHaveCount(4);
    await expect(page.locator('#featured')).toContainText('Sem avaliações ainda');
    await expect(page.locator('#featured')).toContainText('MyFitPenPal');
    await expect(page.locator('#featured')).toContainText('Área de assinantes');

    // About + black footer with giant SVG wordmark
    await expect(
      page.getByRole('heading', {
        level: 2,
        name: 'Ferramentas para o dia a dia, sem complexidade.',
      }),
    ).toBeVisible();
    await expect(page.locator('footer svg.word')).toBeVisible();

    await expectNoA11yViolations(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'hub-v12-desktop.png'),
      fullPage: true,
    });

    // Sitemap excludes auth routes and includes /termos
    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).toContain('/sobre');
    expect(sitemap).toContain('/privacidade');
    expect(sitemap).toContain('/termos');
    expect(sitemap).toContain('/contato');
    expect(sitemap).not.toContain('/entrar');
    expect(sitemap).not.toContain('/criar-conta');
    expect(sitemap).not.toContain('/minha-conta');

    expect(consoleErrors).toEqual([]);
  });

  test('opens fullscreen launcher via Buscar ferramenta & Ctrl+K and filters without accents', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.getByRole('button', { name: /Buscar ferramenta/ }).click();
    const dialog = page.locator('dialog#launcher');
    await expect(dialog).toBeVisible();

    const searchInput = page.locator('#q');
    await searchInput.fill('relogio');
    await expect(page.locator('#apps li')).toHaveCount(1);
    await expect(page.locator('#apps')).toContainText('Tic');

    await searchInput.fill('inexistentexyz');
    await expect(page.locator('#apps li')).toHaveCount(0);
    await expect(page.locator('#none')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // Ctrl+K shortcut opens launcher
    await page.keyboard.press('Control+k');
    await expect(dialog).toBeVisible();
    await page.getByRole('button', { name: 'Fechar' }).click();
    await expect(dialog).toBeHidden();
  });

  test('points account links to centralized account.satortenet.com and passes axe on all public subpages', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const loginHref = await page
      .getByRole('banner')
      .getByRole('link', { name: 'Entrar' })
      .getAttribute('href');
    const registerHref = await page
      .getByRole('banner')
      .getByRole('link', { name: 'Criar conta' })
      .getAttribute('href');
    const footerAccountHref = await page
      .locator('footer')
      .getByRole('link', { name: 'Minha conta' })
      .getAttribute('href');

    expect(loginHref).toMatch(/\/entrar$/);
    expect(loginHref).toContain('account.satortenet.com');
    expect(registerHref).toMatch(/\/criar-conta$/);
    expect(registerHref).toContain('account.satortenet.com');
    expect(footerAccountHref).toContain('account.satortenet.com/');

    for (const route of ['/sobre', '/privacidade', '/termos', '/contato']) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      await expectNoA11yViolations(page);
    }
  });

  test('has zero horizontal overflow at 360px and 320px and mobile burger toggles menu', async ({
    page,
  }) => {
    ensureScreenshotDir();
    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 780 });
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `Overflow on / at ${width}px`).toBe(false);
    }

    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Abrir menu' }).click();
    await expect(page.locator('header nav.open')).toBeVisible();
    await expect(page.getByRole('banner').getByRole('link', { name: 'Entrar' })).toBeVisible();
    await expect(page.getByRole('banner').getByRole('link', { name: 'Criar conta' })).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'hub-v12-mobile-menu.png'),
    });
  });
});
