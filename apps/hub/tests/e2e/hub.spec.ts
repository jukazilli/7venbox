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

test.describe('Satortenet Hub V12 Fidelity, Guides, Contact & AdSense Readiness', () => {
  test('renders 5 real active products (zero Em breve), editorial guides, black footer wordmark and 0 severe axe violations', async ({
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

    await expect(
      page.getByRole('heading', { level: 1, name: 'Muitas ferramentas. Um só lugar.' }),
    ).toBeVisible();
    await expect(page.locator('.board .t')).toHaveCount(25);
    await expect(page.locator('#featured .tool')).toHaveCount(5);
    await expect(
      page.locator('#featured a.tool[href="https://festi.satortenet.com"]'),
    ).toBeVisible();
    await expect(
      page.locator('#featured a.tool[href="https://likify.satortenet.com"]'),
    ).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Em breve');
    await expect(page.locator('body')).not.toContainText('Sem avaliações ainda');
    await expect(page.locator('#guias')).toBeVisible();
    await expect(page.locator('footer svg.word')).toBeVisible();

    await expectNoA11yViolations(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'hub-v12-desktop.png'),
      fullPage: true,
    });

    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).toContain('/sobre/');
    expect(sitemap).toContain('/privacidade/');
    expect(sitemap).toContain('/termos/');
    expect(sitemap).toContain('/contato/');
    expect(sitemap).not.toContain('/entrar');

    expect(consoleErrors).toEqual([]);
  });

  test('opens launcher via Buscar ferramenta & Ctrl+K and filters active products', async ({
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
  });

  test('passes axe on all public subpages including contact form with zero exposed personal email', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    for (const route of ['/sobre/', '/privacidade/', '/termos/', '/contato/']) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      await expectNoA11yViolations(page);
      await expect(page.locator('body')).not.toContainText('smkahrun01@gmail.com');
    }

    await expect(page.locator('form.hub-contact-form')).toBeVisible();
  });

  test('has zero horizontal overflow at 360px and 320px', async ({ page }) => {
    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 780 });
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `Overflow on / at ${width}px`).toBe(false);
    }
  });
});
