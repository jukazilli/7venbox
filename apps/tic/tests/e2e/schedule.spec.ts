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

test.describe('Tic Escalas Wizard R45/R46 (WizardShell, exports, privacy, WCAG 2.2 AA)', () => {
  test('zero external requests, zero console errors and WCAG 2.2 AA on wizard and blog article', async ({
    page,
  }) => {
    ensureScreenshotDir();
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

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/planejador-de-escalas');
    await page.waitForLoadState('networkidle');
    await expectNoA11yViolations(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-escalas-wizard-desktop.png'),
      fullPage: true,
    });

    await page.goto('/blog/como-organizar-escala-de-trabalho-sem-lacunas');
    await page.waitForLoadState('networkidle');
    await expectNoA11yViolations(page);

    expect(externalRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('16-person example, lock/remove/undo, focus management and zero localStorage leakage', async ({
    page,
  }) => {
    ensureScreenshotDir();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/planejador-de-escalas');

    await page.getByRole('button', { name: 'Exemplo: 16 pessoas em 2 datas' }).click();
    const heading = page.getByRole('heading', { name: 'Escala sugerida e ajustes' });
    await expect(heading).toBeVisible();
    await expect(heading).toBeFocused();

    const resultRegion = page.getByRole('region', { name: 'Resultado' });
    await expect(resultRegion).toContainText('60h');
    await expect(resultRegion).toContainText('16 pessoas escaladas');
    await expect(page.getByRole('button', { name: 'Enviar no WhatsApp' })).toBeVisible();

    // Production credibility: zero internal engineering jargon visible
    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(bodyText).not.toContain('Heurística determinística');
    expect(bodyText).not.toContain('R46');
    expect(bodyText).not.toContain('tic-domain@');
    expect(bodyText).not.toContain('otimalidade');

    // Switch to table-by-person matrix view and filter by name
    await page.getByRole('button', { name: 'Por pessoa (tabela)' }).click();
    const matrixRegion = page.getByRole('region', { name: 'Matriz por pessoa' });
    await expect(matrixRegion).toBeVisible();
    await expect(matrixRegion.getByRole('columnheader', { name: '24/12' })).toBeVisible();
    await expect(matrixRegion.getByRole('columnheader', { name: '31/12' })).toBeVisible();
    await expect(matrixRegion.getByRole('columnheader', { name: 'Total de horas' })).toBeVisible();
    await expect(matrixRegion.locator('.sat-cell-off').first()).toHaveText('Folga');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-escalas-tabela-desktop.png'),
      fullPage: true,
    });
    await page.getByLabel('Encontrar pessoa').fill('Pessoa 1');
    await expect(page.locator('.sat-person-table tbody tr')).toHaveCount(8);
    await page.getByLabel('Encontrar pessoa').fill('');
    await page.getByRole('button', { name: 'Por data' }).click();

    // Zero names stored in localStorage
    const lsLength = await page.evaluate(() => window.localStorage.length);
    expect(lsLength).toBe(0);

    await expectNoA11yViolations(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'tic-escalas-result-desktop.png'),
      fullPage: true,
    });

    // Remove one assignment and undo
    await page
      .getByRole('button', { name: /Remover Pessoa/ })
      .first()
      .click();
    await expect(resultRegion).toContainText('15 pessoas escaladas');
    await page.getByRole('button', { name: 'Desfazer ajuste' }).click();
    await expect(resultRegion).toContainText('16 pessoas escaladas');

    // Navigate back to Equipe step preserving people
    await page.getByRole('button', { name: /Equipe/ }).click();
    await expect(page.getByRole('heading', { name: 'Quem está disponível?' })).toBeFocused();
    await expect(page.getByText('16 de 20 pessoas.')).toBeVisible();
  });

  test('24h coverage example, real local exports and mobile responsive viewports', async ({
    page,
  }) => {
    ensureScreenshotDir();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/planejador-de-escalas');
    await page.getByRole('button', { name: 'Exemplo: Cobertura 24h' }).click();

    const resultRegion = page.getByRole('region', { name: 'Resultado' });
    await expect(resultRegion).toContainText('70h');
    await expect(resultRegion).toContainText('10 pessoas escaladas');
    await expect(
      page.getByRole('region', { name: 'Cobertura por faixa de horário' }),
    ).toBeVisible();

    const csvPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Baixar CSV' }).click();
    const csvPath = await (await csvPromise).path();
    if (!csvPath) {
      throw new Error('CSV download path missing');
    }
    const csvBuf = fs.readFileSync(csvPath);
    expect(csvBuf.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))).toBe(true);
    expect(csvBuf.toString('utf8')).toContain('70h');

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
      await page.goto('/planejador-de-escalas');
      await page.getByRole('button', { name: 'Exemplo: 16 pessoas em 2 datas' }).click();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `Overflow at ${width}px`).toBe(false);
      if (width === 360) {
        await expectNoA11yViolations(page);
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, 'tic-escalas-mobile.png'),
          fullPage: true,
        });
      }
    }
  });
});
