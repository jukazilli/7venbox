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

test.describe('Tic Dias vertical slice (E2E, calendar, exports, SEO, WCAG 2.2 AA)', () => {
  test('zero external requests, zero console errors and WCAG 2.2 AA across new routes', async ({
    page,
  }) => {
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
      '/contador-de-dias',
      '/blog',
      '/blog/diferenca-entre-dias-corridos-e-dias-uteis',
    ]) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      await expectNoA11yViolations(page);
    }

    expect(externalRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('Mode 1 (Contar dias T03): A06, endpoints, manual blocked dates, errors and uncovered year', async ({
    page,
  }) => {
    ensureScreenshotDir();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/contador-de-dias');

    // Fill 01/12/2026 to 31/03/2027 -> 85 useful days, 121 calendar days, 2 fixed holidays (no weekend dump)
    await page.getByLabel('Data inicial', { exact: true }).fill('2026-12-01');
    await page.getByLabel('Data final', { exact: true }).fill('2027-03-31');
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('85 dias úteis');
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText(
      '121 dias corridos',
    );
    await page.getByText('Ver detalhes do cálculo', { exact: true }).click();
    const detailTable = page.locator('.tic-detail-table');
    await expect(detailTable).toContainText('Natal');
    await expect(detailTable).toContainText('Sexta-feira');
    await expect(detailTable).toContainText('Sábado (25/12/2027)');
    await expect(detailTable).toContainText('Confraternização Universal');
    await expect(detailTable).toContainText('Sábado (01/01/2028)');
    await expect(detailTable).not.toContainText('Dia não selecionado');

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-dias-desktop.png'),
      fullPage: true,
    });

    // Fill 24/12/2026 to 28/12/2026 -> 2 useful days, 5 calendar days
    await page.getByLabel('Data inicial', { exact: true }).fill('2026-12-24');
    await page.getByLabel('Data final', { exact: true }).fill('2026-12-28');
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('2 dias úteis');
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('5 dias corridos');

    // Ensure no user dates leaked into URL
    expect(page.url()).not.toContain('2026-12-24');
    expect(page.url()).not.toContain('2026-12-28');

    // Exclude start date -> 1 useful day, 4 calendar days
    await page.getByText('Opções de contagem', { exact: true }).click();
    await page.getByLabel('Contar a data inicial').uncheck();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('1 dia útil');
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('4 dias corridos');

    // Restore start date, add manual blocked date 2026-12-28 -> 1 useful day
    await page.getByLabel('Contar a data inicial').check();
    await page.getByLabel('Feriados locais e folgas').fill('2026-12-28');
    await page.getByRole('button', { name: 'Adicionar data' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('1 dia útil');

    // Remove manual blocked date -> back to 2 useful days
    await page.getByRole('button', { name: 'Remover data 28/12/2026' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('2 dias úteis');

    // Inverted range -> error and stale result hidden
    await page.getByLabel('Data inicial', { exact: true }).fill('2026-12-28');
    await page.getByLabel('Data final', { exact: true }).fill('2026-12-24');
    await expect(page.getByRole('alert')).toContainText(/anterior/);
    await expect(page.getByRole('region', { name: 'Resultado' })).toHaveCount(0);

    // Uncovered holiday year (2028) warns when national=true, works when disabled
    await page.getByLabel('Data inicial', { exact: true }).fill('2028-02-28');
    await page.getByLabel('Data final', { exact: true }).fill('2028-03-01');
    await expect(page.getByRole('alert')).toContainText(/2026 e 2027/);
    await page.getByLabel(/Excluir feriados nacionais fixos/).uncheck();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('3 dias corridos');
  });

  test('Mode 2 (Encontrar uma data T04): +1/-1/0 useful and year boundary calendar days', async ({
    page,
  }) => {
    await page.goto('/contador-de-dias?modo=encontrar');
    await page.getByRole('button', { name: 'Usar exemplo' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText(
      '28 de dezembro de 2026',
    );

    await page.getByLabel('Quando?').selectOption('before');
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText(
      '23 de dezembro de 2026',
    );

    await page.getByLabel('Quantos dias?').fill('0');
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText(
      '24 de dezembro de 2026',
    );

    await page.getByLabel('Data de referência').fill('2026-12-30');
    await page.getByLabel('Quantos dias?').fill('2');
    await page.getByLabel('Quando?').selectOption('after');
    await page.getByLabel('Quais dias?').selectOption('calendar');
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText(
      '1 de janeiro de 2027',
    );
  });

  test('Real local exports (CSV BOM/;, XLSX PK, PDF %PDF-) on Dias', async ({ page }) => {
    await page.goto('/contador-de-dias');
    await page.getByRole('button', { name: 'Usar exemplo' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('2 dias úteis');

    const csvPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Baixar CSV' }).click();
    const csvPath = await (await csvPromise).path();
    if (!csvPath) {
      throw new Error('CSV download path missing');
    }
    const csvBuf = fs.readFileSync(csvPath);
    expect(csvBuf.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))).toBe(true);
    expect(csvBuf.toString('utf8')).toContain('2 dias úteis');

    const xlsxPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Baixar Excel (.xlsx)' }).click();
    const xlsxPath = await (await xlsxPromise).path();
    if (!xlsxPath) {
      throw new Error('XLSX download path missing');
    }
    expect(fs.readFileSync(xlsxPath).subarray(0, 2).toString('ascii')).toBe('PK');

    const pdfPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Baixar PDF' }).click();
    const pdfPath = await (await pdfPromise).path();
    if (!pdfPath) {
      throw new Error('PDF download path missing');
    }
    expect(fs.readFileSync(pdfPath).subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });

  test('Cross-navigation, responsive viewports (1280, 360, 320), SEO and screenshots', async ({
    page,
    request,
  }) => {
    ensureScreenshotDir();

    // Cross-nav via sidebar on desktop
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/calculadora-de-horas');
    await page
      .getByRole('navigation', { name: 'Ferramentas do Tic' })
      .getByRole('link', { name: 'Dias úteis' })
      .click();
    await expect(page).toHaveURL(/\/contador-de-dias$/);
    await expect(page.getByRole('heading', { name: 'Contador de dias úteis' })).toBeVisible();

    await page.goto('/');
    const cardImgBox = await page.locator('.tic-article-card__img').first().boundingBox();
    expect(cardImgBox?.height ?? 0).toBeLessThan(350);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-home-slice2-desktop.png'),
      fullPage: true,
    });

    await page.goto('/blog/diferenca-entre-dias-corridos-e-dias-uteis');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-dias-blog-desktop.png'),
      fullPage: true,
    });

    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 780 });
      for (const route of [
        '/',
        '/contador-de-dias',
        '/blog/diferenca-entre-dias-corridos-e-dias-uteis',
      ]) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow, `Horizontal overflow on ${route} at ${width}px`).toBe(false);
      }

      if (width === 360) {
        await page.goto('/contador-de-dias');
        await page.getByRole('button', { name: 'Usar exemplo' }).click();
        await expectNoA11yViolations(page);
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, 'tic-dias-mobile.png'),
          fullPage: true,
        });
      }
    }

    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).toContain('https://tic.satortenet.com/contador-de-dias');
    expect(sitemap).toContain(
      'https://tic.satortenet.com/blog/diferenca-entre-dias-corridos-e-dias-uteis',
    );
    expect(sitemap).toContain('https://tic.satortenet.com/blog/como-calcular-horas-trabalhadas');

    const rss = await (await request.get('/blog/feed.xml')).text();
    expect(rss).toContain('diferenca-entre-dias-corridos-e-dias-uteis');
    expect(rss).toContain('como-calcular-horas-trabalhadas');

    await page.goto('/contador-de-dias');
    expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(
      'https://tic.satortenet.com/contador-de-dias',
    );
  });
});
