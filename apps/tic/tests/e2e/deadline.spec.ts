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

test.describe('Tic Prazos vertical slice (E2E, handoff, exports, SEO, WCAG 2.2 AA)', () => {
  test('zero external requests, zero console errors and WCAG 2.2 AA across Slice 3 routes', async ({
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
      '/planejador-de-prazos',
      '/blog',
      '/blog/como-estimar-prazo-por-horas-disponiveis',
    ]) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      await expectNoA11yViolations(page);
    }

    expect(externalRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('A01, A02 with undo, R12-A06 margin, R12-A08 closed holiday confirmation and A05', async ({
    page,
  }) => {
    ensureScreenshotDir();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/planejador-de-prazos');

    // A01: load example -> 15h from 2026-12-22 at 4h/day with limit 2026-12-28
    await page.getByRole('button', { name: 'Usar exemplo' }).click();
    const resultRegion = page.getByRole('region', { name: 'Resultado' });
    await expect(resultRegion).toContainText('28 de dezembro de 2026');
    await expect(resultRegion).toContainText('Sobra 1h até a data limite. 16h disponíveis.');

    // User inputs never leak into URL
    expect(page.url()).not.toContain('2026-12-22');
    expect(page.url()).not.toContain('2026-12-28');
    expect(page.url()).not.toContain('15');

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-prazos-desktop.png'),
      fullPage: true,
    });

    // A02: override 2026-12-23 = 2h -> completion shifts to 29 de dezembro de 2026, Falta 1h
    await page.getByText('Ajustar um dia', { exact: true }).click();
    await page.getByLabel('Dia a ajustar').fill('2026-12-23');
    await page.getByLabel('Horas disponíveis nesse dia').fill('2');
    await page.getByRole('button', { name: 'Aplicar ajuste' }).click();
    await expect(resultRegion).toContainText('29 de dezembro de 2026');
    await expect(resultRegion).toContainText('Falta 1h até a data limite.');

    // Single-step undo returns to A01 preserving main inputs
    await page.getByRole('button', { name: 'Desfazer ajuste' }).click();
    await expect(resultRegion).toContainText('28 de dezembro de 2026');
    await expect(resultRegion).toContainText('Sobra 1h até a data limite. 16h disponíveis.');

    // R12-A08: override closed holiday 2026-12-25 = 3h without checkbox triggers alert
    await page.getByLabel('Dia a ajustar').fill('2026-12-25');
    await page.getByLabel('Horas disponíveis nesse dia').fill('3');
    await page.getByRole('button', { name: 'Aplicar ajuste' }).click();
    await expect(page.getByRole('alert')).toContainText(/dia fechado/);

    // Check explicit confirmation -> recalculates completion to 25 de dezembro de 2026
    await page.getByLabel('Disponível mesmo se o dia estiver fechado').check();
    await page.getByRole('button', { name: 'Aplicar ajuste' }).click();
    await expect(resultRegion).toContainText('25 de dezembro de 2026');

    // Remove Christmas override for next check
    await page.getByRole('button', { name: 'Remover ajuste de 25/12/2026' }).click();
    await expect(resultRegion).toContainText('28 de dezembro de 2026');

    // R12-A06: 10h + 10% margin, limit 2026-12-23 -> 24 de dezembro de 2026, Faltam 3h
    await page.getByLabel('Quantas horas você precisa?').fill('10');
    await page.getByLabel('Margem para imprevistos').fill('10');
    await page.getByLabel('Data de entrega combinada (opcional)').fill('2026-12-23');
    await expect(resultRegion).toContainText('24 de dezembro de 2026');
    await expect(resultRegion).toContainText('Faltam 3h até a data limite.');

    // Invalid limit before start hides result and export
    await page.getByLabel('Data de entrega combinada (opcional)').fill('2026-12-21');
    await expect(page.getByRole('alert')).toContainText(/entre o início/);
    await expect(resultRegion).toHaveCount(0);

    // R12-A09: limit outside holiday coverage omits export panel
    await page.getByLabel('Data de entrega combinada (opcional)').fill('2028-01-10');
    await expect(resultRegion).toContainText(/2026 e 2027/);
    await expect(page.getByText('Exportar e compartilhar')).toHaveCount(0);

    // A05: effort = 0 displays 0h without inventing a completion date
    await page.getByLabel('Data de entrega combinada (opcional)').fill('');
    await page.getByLabel('Quantas horas você precisa?').fill('0');
    await expect(resultRegion).toContainText('0h');
    await expect(resultRegion).toContainText('Nenhum trabalho a distribuir.');
  });

  test('explicit opt-in handoff from Horas to Prazos (US-T01-B)', async ({ page }) => {
    await page.goto('/calculadora-de-horas');
    await page.getByRole('button', { name: 'Exemplo de um dia' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText('8h 15min');

    await page.getByRole('button', { name: 'Usar este tempo para estimar um prazo' }).click();
    await expect(page).toHaveURL(/\/planejador-de-prazos$/);

    const handoffBanner = page.getByRole('region', { name: 'Transferência recebida' });
    await expect(handoffBanner).toBeVisible();
    await expect(handoffBanner).toContainText('8h 15min');
    await expect(handoffBanner).toContainText('8,25 h');
    expect(page.url()).not.toContain('8');

    await page.getByRole('button', { name: 'Usar esse tempo' }).click();
    await expect(page.getByLabel('Quantas horas você precisa?')).toHaveValue('8,25');
    await expect(handoffBanner).toHaveCount(0);
  });

  test('Real local exports (CSV BOM/;, XLSX PK, PDF %PDF-) on Prazos', async ({ page }) => {
    await page.goto('/planejador-de-prazos');
    await page.getByRole('button', { name: 'Usar exemplo' }).click();
    await expect(page.getByRole('region', { name: 'Resultado' })).toContainText(
      '28 de dezembro de 2026',
    );
    await page.getByText('Exportar e compartilhar').click();

    const csvPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Baixar CSV' }).click();
    const csvPath = await (await csvPromise).path();
    if (!csvPath) {
      throw new Error('CSV download path missing');
    }
    const csvBuf = fs.readFileSync(csvPath);
    expect(csvBuf.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))).toBe(true);
    expect(csvBuf.toString('utf8')).toContain('28 de dezembro de 2026');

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

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/contador-de-dias');
    await page
      .getByRole('navigation', { name: 'Ferramentas do Tic' })
      .getByRole('link', { name: 'Prazos de entrega' })
      .click();
    await expect(page).toHaveURL(/\/planejador-de-prazos$/);
    await expect(
      page.getByRole('heading', { name: 'Calculadora de prazos de entrega' }),
    ).toBeVisible();

    await page.goto('/');
    const cardImgBox = await page.locator('.tic-article-card__img').first().boundingBox();
    expect(cardImgBox?.height ?? 0).toBeLessThan(220);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-home-slice3-desktop.png'),
      fullPage: true,
    });

    await page.goto('/blog/como-estimar-prazo-por-horas-disponiveis');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-prazos-blog-desktop.png'),
      fullPage: true,
    });

    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 780 });
      for (const route of [
        '/',
        '/planejador-de-prazos',
        '/blog/como-estimar-prazo-por-horas-disponiveis',
      ]) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow, `Horizontal overflow on ${route} at ${width}px`).toBe(false);
      }

      if (width === 360) {
        await page.goto('/planejador-de-prazos');
        await page.getByRole('button', { name: 'Usar exemplo' }).click();
        await expectNoA11yViolations(page);
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, 'tic-prazos-mobile.png'),
          fullPage: true,
        });
      }
    }

    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).toContain('https://tic.satortenet.com/planejador-de-prazos');
    expect(sitemap).toContain(
      'https://tic.satortenet.com/blog/como-estimar-prazo-por-horas-disponiveis',
    );
    expect(sitemap).toContain(
      'https://tic.satortenet.com/blog/diferenca-entre-dias-corridos-e-dias-uteis',
    );
    expect(sitemap).toContain('https://tic.satortenet.com/blog/como-calcular-horas-trabalhadas');

    const rss = await (await request.get('/blog/feed.xml')).text();
    expect(rss).toContain('como-estimar-prazo-por-horas-disponiveis');
    expect(rss).toContain('diferenca-entre-dias-corridos-e-dias-uteis');
    expect(rss).toContain('como-calcular-horas-trabalhadas');

    await page.goto('/planejador-de-prazos');
    expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(
      'https://tic.satortenet.com/planejador-de-prazos',
    );
  });
});
