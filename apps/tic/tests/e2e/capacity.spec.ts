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

test.describe('Tic Capacidade vertical slice (T10/T11, exports, handoff, WCAG 2.2 AA)', () => {
  test('zero external requests, zero console errors and WCAG 2.2 AA', async ({ page }) => {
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
      '/calculadora-de-capacidade',
      '/blog/capacidade-de-equipe-horas-necessarias-e-disponiveis',
    ]) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      await expectNoA11yViolations(page);
    }

    expect(externalRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('B05/B07 direct calculation, group breakdown, A/B comparison and undo', async ({ page }) => {
    ensureScreenshotDir();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/calculadora-de-capacidade');

    await page.getByRole('button', { name: 'Exemplo com ausências' }).click();
    const resultRegion = page.getByRole('region', { name: 'Resultado' });
    await expect(resultRegion).toContainText('Faltam 12h');
    await expect(resultRegion).toContainText(
      'Horas disponíveis não garantem cobertura simultânea dos turnos.',
    );

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-capacidade-desktop.png'),
      fullPage: true,
    });

    // Expand group breakdown and apply 10% overhead
    await page.getByText('Detalhar disponibilidade', { exact: true }).click();
    await page.getByLabel('Reserva para rotina e imprevistos').fill('10');
    await expect(resultRegion).toContainText('Faltam 22h 48min');

    // Switch to Scenarios A/B mode
    await page.goto('/calculadora-de-capacidade?modo=cenarios');
    await page.getByRole('button', { name: 'Usar exemplo A/B' }).click();
    await expect(resultRegion).toContainText('−10h');
    await page.getByLabel('Cenário B (horas disponíveis)').fill('130');
    await expect(resultRegion).toContainText('10h');
    await page.getByRole('button', { name: 'Desfazer ajuste em B' }).click();
    await expect(resultRegion).toContainText('−10h');
  });

  test('real local exports (CSV BOM/;, XLSX PK, PDF %PDF-) and responsive mobile screenshot', async ({
    page,
  }) => {
    ensureScreenshotDir();
    await page.goto('/calculadora-de-capacidade');
    await page.getByRole('button', { name: 'Exemplo com ausências' }).click();
    await page.getByText('Exportar e compartilhar').click();

    const csvPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Baixar CSV' }).click();
    const csvPath = await (await csvPromise).path();
    if (!csvPath) {
      throw new Error('CSV download path missing');
    }
    const csvBuf = fs.readFileSync(csvPath);
    expect(csvBuf.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))).toBe(true);
    expect(csvBuf.toString('utf8')).toContain('Faltam 12h');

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

    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 780 });
      await page.goto('/calculadora-de-capacidade');
      await page.getByRole('button', { name: 'Exemplo com ausências' }).click();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `Overflow at ${width}px`).toBe(false);
      if (width === 360) {
        await expectNoA11yViolations(page);
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, 'tic-capacidade-mobile.png'),
          fullPage: true,
        });
      }
    }
  });
});
