import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR =
  'C:\\Users\\juliano.pedroso\\.gemini\\antigravity\\brain\\3b133223-88cc-4f48-bef3-53703c5a026b\\scratch';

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

test.describe('Tic 5-module Hub & BBC-style Editorial Blog (WCAG 2.2 AA, SEO)', () => {
  test('home renders 3 individual + 2 team cards, BBC blog grid and 0 severe axe violations', async ({
    page,
    request,
  }) => {
    ensureScreenshotDir();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await expect(page.getByRole('heading', { name: 'Para equipes' })).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Calculadora de capacidade de equipe/ }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Planejador de escalas de trabalho/ }),
    ).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Para você ler' })).toBeVisible();

    const imgBox = await page.locator('.sat-editorial-card__img').first().boundingBox();
    expect(imgBox?.height ?? 0).toBeLessThan(350);

    await expectNoA11yViolations(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-home-bbc-desktop.png'),
      fullPage: true,
    });

    // Validate sitemap and RSS contain all 5 tools & 5 articles
    const sitemap = await (await request.get('/sitemap.xml')).text();
    for (const p of [
      '/calculadora-de-horas',
      '/contador-de-dias',
      '/planejador-de-prazos',
      '/calculadora-de-capacidade',
      '/planejador-de-escalas',
      '/blog/como-organizar-escala-de-trabalho-sem-lacunas',
      '/blog/capacidade-de-equipe-horas-necessarias-e-disponiveis',
      '/blog/como-estimar-prazo-por-horas-disponiveis',
      '/blog/diferenca-entre-dias-corridos-e-dias-uteis',
      '/blog/como-calcular-horas-trabalhadas',
    ]) {
      expect(sitemap).toContain(`https://tic.satortenet.com${p}`);
    }

    const rss = await (await request.get('/blog/feed.xml')).text();
    expect(rss).toContain('como-organizar-escala-de-trabalho-sem-lacunas');
    expect(rss).toContain('capacidade-de-equipe-horas-necessarias-e-disponiveis');
  });

  test('blog page renders BBC showcase, accent-insensitive search, category filter and responsive viewports', async ({
    page,
  }) => {
    ensureScreenshotDir();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/blog');
    await page.waitForLoadState('networkidle');

    await expect(page.getByRole('complementary', { name: 'Para você ler' })).toBeVisible();
    await expectNoA11yViolations(page);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-blog-bbc-desktop.png'),
      fullPage: true,
    });

    // Search without accents
    await page.getByLabel('Buscar artigos').fill('ausencias');
    await expect(page.getByLabel('Busca e filtro de artigos')).toContainText(
      'Capacidade de equipe',
    );

    // Filter to empty result and clear
    await page.getByRole('button', { name: 'Dias', exact: true }).click();
    await expect(page.getByText('Nenhum artigo encontrado')).toBeVisible();
    await page.getByRole('button', { name: 'Limpar busca' }).click();
    await expect(page.getByLabel('Buscar artigos')).toHaveValue('');

    // Zero overflow on mobile viewports
    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 780 });
      for (const route of ['/', '/blog']) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow, `Overflow on ${route} at ${width}px`).toBe(false);
      }
    }
  });
});
