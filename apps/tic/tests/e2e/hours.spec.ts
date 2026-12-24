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

test.describe('Tic Horas vertical slice (E2E, exports, privacy, SEO, WCAG 2.2 AA)', () => {
  test('zero external requests and zero console errors across public pages', async ({ page }) => {
    const externalRequests: string[] = [];
    const consoleErrors: string[] = [];

    page.on('request', (req) => {
      const url = new URL(req.url());
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
          externalRequests.push(req.url());
        }
      }
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    for (const route of [
      '/',
      '/calculadora-de-horas',
      '/blog',
      '/blog/como-calcular-horas-trabalhadas',
    ]) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      await expectNoA11yViolations(page);
    }

    expect(externalRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('Mode 1 (Horas trabalhadas): 1-day, week example, add/repeat/remove/undo and overnight guard', async ({
    page,
  }) => {
    ensureScreenshotDir();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/calculadora-de-horas');

    // Fill 1 day: 08:30 to 17:45 with 01:00 pause = 8h 15min
    await page.getByLabel('Entrada').fill('08:30');
    await page.getByLabel('Saída').fill('17:45');
    await page.getByLabel(/Intervalo/).fill('01:00');
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('8h 15min');

    // Ensure no user input leaked into URL
    expect(page.url()).not.toContain('08:30');
    expect(page.url()).not.toContain('17:45');

    // Screenshot desktop calculator with valid result
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-horas-desktop.png'),
      fullPage: true,
    });

    // Repeat last day -> 2 days = 16h 30min
    await page.getByRole('button', { name: 'Repetir último dia' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('16h 30min');

    // Remove day 2 -> back to 8h 15min, then undo -> back to 16h 30min
    await page.getByRole('button', { name: 'Remover dia 2' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('8h 15min');
    await page.getByRole('button', { name: 'Desfazer remoção' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('16h 30min');

    // Week example -> 39h
    await page.getByRole('button', { name: 'Exemplo de semana' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('39h');

    // Overnight without explicit confirmation shows error and removes stale result
    await page.getByRole('button', { name: 'Limpar campos' }).click();
    await page.getByLabel('Entrada').fill('22:00');
    await page.getByLabel('Saída').fill('06:00');
    await page.getByLabel(/Intervalo/).fill('01:00');
    await expect(page.getByRole('alert')).toContainText(/dia seguinte/);
    await expect(page.getByRole('region', { name: 'Resultado' })).toHaveCount(0);

    // Checking next day yields 7h
    await page.getByLabel('Terminou no dia seguinte').check();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('7h');
  });

  test('Mode 2 (Somar e subtrair): T-A08 positive >24h and negative total', async ({ page }) => {
    await page.goto('/calculadora-de-horas?modo=somar');
    await page.getByRole('button', { name: 'Usar exemplo' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('27h 10min');

    // Remove row 3 and test 8h - 10h = −2h
    await page.getByRole('button', { name: 'Remover linha 3' }).click();
    await page.getByLabel('Horas', { exact: true }).fill('8');
    await page.getByLabel('Minutos', { exact: true }).fill('0');
    await page.getByLabel('Operação 2').selectOption('-');
    await page.getByLabel('Horas 2').fill('10');
    await page.getByLabel('Minutos 2').fill('0');
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('\u22122h');
  });

  test('Mode 3 (Entre horários): A03 overnight and A04 invalid pause blocks stale export', async ({
    page,
  }) => {
    await page.goto('/calculadora-de-horas?modo=intervalo');
    await page.getByRole('button', { name: 'Usar exemplo' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('7h');

    // Change pause to 500 -> error appears and export/result disappear
    await page.getByLabel(/Intervalo/).fill('500');
    await expect(page.getByRole('alert')).toContainText(/pausa/i);
    await expect(page.getByRole('region', { name: 'Resultado' })).toHaveCount(0);
  });

  test('Mode 4 (Converter horas): bidirectional 7,30 h <-> 7h 18min', async ({ page }) => {
    await page.goto('/calculadora-de-horas?modo=converter');
    await page.getByRole('button', { name: 'Usar exemplo' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('7h 18min');

    await page.getByRole('button', { name: 'Horas e minutos para decimal' }).click();
    await page.getByRole('button', { name: 'Usar exemplo' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('7,30 h');
  });

  test('Real local exports (CSV BOM/;, XLSX PK, PDF %PDF-) and zero login required', async ({
    page,
  }) => {
    await page.goto('/calculadora-de-horas');
    await page.getByRole('button', { name: 'Exemplo de um dia' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('8h 15min');

    await page.getByText('Exportar e compartilhar').click();

    // CSV download
    const csvPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Baixar CSV' }).click();
    const csvDownload = await csvPromise;
    const csvPath = await csvDownload.path();
    if (!csvPath) {
      throw new Error('CSV download path missing');
    }
    const csvBuf = fs.readFileSync(csvPath);
    expect(csvBuf.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))).toBe(true);
    const csvText = csvBuf.toString('utf8');
    expect(csvText).toContain(';');
    expect(csvText).toContain('8h 15min');

    // XLSX download (ZIP container starts with PK)
    const xlsxPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Baixar Excel (.xlsx)' }).click();
    const xlsxDownload = await xlsxPromise;
    const xlsxPath = await xlsxDownload.path();
    if (!xlsxPath) {
      throw new Error('XLSX download path missing');
    }
    const xlsxBuf = fs.readFileSync(xlsxPath);
    expect(xlsxBuf.subarray(0, 2).toString('ascii')).toBe('PK');

    // PDF download (starts with %PDF-)
    const pdfPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Baixar PDF' }).click();
    const pdfDownload = await pdfPromise;
    const pdfPath = await pdfDownload.path();
    if (!pdfPath) {
      throw new Error('PDF download path missing');
    }
    const pdfBuf = fs.readFileSync(pdfPath);
    expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });

  test('Responsive viewports (1280, 360, 320), screenshots and zero horizontal overflow', async ({
    page,
  }) => {
    ensureScreenshotDir();

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const cardImgBox = await page.locator('.tic-article-card__img').first().boundingBox();
    expect(cardImgBox?.height ?? 0).toBeLessThan(220);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-home-desktop.png'),
      fullPage: true,
    });

    await page.goto('/blog/como-calcular-horas-trabalhadas');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-blog-desktop.png'),
      fullPage: true,
    });

    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 780 });
      for (const route of ['/', '/calculadora-de-horas', '/blog/como-calcular-horas-trabalhadas']) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow, `Horizontal overflow on ${route} at ${width}px`).toBe(false);
      }

      if (width === 360) {
        await page.goto('/calculadora-de-horas');
        await page.getByRole('button', { name: 'Exemplo de um dia' }).click();
        await expectNoA11yViolations(page);
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, 'tic-horas-mobile.png'),
          fullPage: true,
        });
      }
    }
  });

  test('Technical SEO endpoints (sitemap, robots, RSS feed, canonical, 404)', async ({
    page,
    request,
  }) => {
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    const sitemapBody = await sitemap.text();
    expect(sitemapBody).toContain('https://tic.satortenet.com/calculadora-de-horas');
    expect(sitemapBody).not.toContain('/404');

    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain('Sitemap: https://tic.satortenet.com/sitemap.xml');

    const rss = await request.get('/blog/feed.xml');
    expect(rss.status()).toBe(200);
    const rssBody = await rss.text();
    expect(rssBody).toContain('<rss version="2.0"');
    expect(rssBody).toContain('como-calcular-horas-trabalhadas');

    await page.goto('/calculadora-de-horas');
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://tic.satortenet.com/calculadora-de-horas');

    const notFound = await page.goto('/rota-inexistente');
    expect(notFound?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
  });
});
