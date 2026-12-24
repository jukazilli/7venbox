import type { CellObject } from 'write-excel-file/browser';
import {
  buildCsvContent,
  buildPlainTextSummary,
  neutralizeSpreadsheetFormula,
  type HoursExportSnapshot,
} from '@7venbox/tic-domain';
import type { ExportHandlers } from '@7venbox/ui';

function slugifyFilename(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportCsv(snapshot: HoursExportSnapshot): Promise<void> {
  const content = buildCsvContent(snapshot);
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const filename = `tic-${slugifyFilename(snapshot.modeLabel)}.csv`;
  triggerDownload(blob, filename);
}

export async function exportXlsx(snapshot: HoursExportSnapshot): Promise<void> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');

  const textCell = (value: string, bold = false): CellObject => ({
    value: neutralizeSpreadsheetFormula(value),
    type: String,
    ...(bold ? { fontWeight: 'bold' as const } : {}),
  });

  const rows: CellObject[][] = [
    [textCell('Ferramenta', true), textCell(snapshot.title)],
    [textCell('Modo', true), textCell(snapshot.modeLabel)],
    [textCell(snapshot.primaryLabel, true), textCell(snapshot.primaryValue, true)],
    [textCell('Resumo', true), textCell(snapshot.context)],
    [textCell('Versão da regra', true), textCell(snapshot.ruleVersion)],
    [textCell('Gerado em', true), textCell(snapshot.generatedAtIso)],
  ];

  if (snapshot.premises.length > 0) {
    rows.push([]);
    rows.push([textCell('Premissas', true)]);
    for (const premise of snapshot.premises) {
      rows.push([textCell(premise)]);
    }
  }

  if (snapshot.facts.length > 0) {
    rows.push([]);
    rows.push([textCell('Item', true), textCell('Valor', true)]);
    for (const fact of snapshot.facts) {
      rows.push([textCell(fact.label), textCell(fact.value)]);
    }
  }

  if (snapshot.tableHeaders && snapshot.tableRows && snapshot.tableRows.length > 0) {
    rows.push([]);
    rows.push(snapshot.tableHeaders.map((header) => textCell(header, true)));
    for (const row of snapshot.tableRows) {
      rows.push(row.map((cell) => textCell(cell)));
    }
  }

  const filename = `tic-${slugifyFilename(snapshot.modeLabel)}.xlsx`;
  await writeXlsxFile(rows, {
    sheet: 'Horas',
    columns: [{ width: 24 }, { width: 32 }, { width: 16 }, { width: 16 }, { width: 16 }],
  }).toFile(filename);
}

export async function exportPdf(snapshot: HoursExportSnapshot): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const margin = 16;
  const maxWidth = pageWidth - margin * 2;
  let y = 20;

  const ensureSpace = (needed: number): void => {
    if (y + needed > 280) {
      doc.addPage();
      y = 20;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(24, 24, 27);
  doc.text('tic.', margin, y);
  y += 10;

  doc.setFontSize(14);
  doc.text(`${snapshot.title}: ${snapshot.modeLabel}`, margin, y);
  y += 10;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(99, 102, 110);
  doc.text(
    `Versão da regra: ${snapshot.ruleVersion} | Gerado em: ${snapshot.generatedAtIso}`,
    margin,
    y,
  );
  y += 10;

  doc.setDrawColor(228, 228, 231);
  doc.line(margin, y, pageWidth - margin, y);
  y += 10;

  doc.setTextColor(99, 102, 110);
  doc.setFontSize(10);
  doc.text(snapshot.primaryLabel, margin, y);
  y += 9;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(47, 91, 234);
  doc.text(snapshot.primaryValue, margin, y);
  y += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(24, 24, 27);
  const contextLines = doc.splitTextToSize(snapshot.context, maxWidth) as string[];
  doc.text(contextLines, margin, y);
  y += contextLines.length * 6 + 4;

  if (snapshot.facts.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Resumo do cálculo', margin, y);
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    for (const fact of snapshot.facts) {
      ensureSpace(7);
      doc.text(`${fact.label}: ${fact.value}`, margin, y);
      y += 6;
    }
    y += 4;
  }

  if (snapshot.tableHeaders && snapshot.tableRows && snapshot.tableRows.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Detalhamento', margin, y);
    y += 7;
    doc.setFontSize(9);
    const colWidth = maxWidth / snapshot.tableHeaders.length;
    snapshot.tableHeaders.forEach((header, idx) => {
      doc.text(header, margin + idx * colWidth, y);
    });
    y += 6;
    doc.setFont('helvetica', 'normal');
    for (const row of snapshot.tableRows) {
      ensureSpace(7);
      row.forEach((cell, idx) => {
        doc.text(cell, margin + idx * colWidth, y);
      });
      y += 6;
    }
    y += 4;
  }

  if (snapshot.premises.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Premissas', margin, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(99, 102, 110);
    for (const premise of snapshot.premises) {
      const wrapped = doc.splitTextToSize(premise, maxWidth) as string[];
      ensureSpace(wrapped.length * 5 + 2);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 5 + 1;
    }
  }

  const filename = `tic-${slugifyFilename(snapshot.modeLabel)}.pdf`;
  doc.save(filename);
}

export async function copySummary(snapshot: HoursExportSnapshot): Promise<boolean> {
  const text = buildPlainTextSummary(snapshot);
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback below.
    }
  }

  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.append(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    return ok;
  }

  return false;
}

export function shareWhatsApp(
  snapshot: HoursExportSnapshot,
): 'shared' | 'opened' | 'cancelled' | 'error' {
  const text = buildPlainTextSummary(snapshot);
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  try {
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (opened === null) {
      return 'error';
    }
    return 'opened';
  } catch {
    return 'error';
  }
}

export const hoursExportHandlers: ExportHandlers = {
  onPdf: exportPdf,
  onXlsx: exportXlsx,
  onCsv: exportCsv,
  onCopy: copySummary,
  onWhatsApp: shareWhatsApp,
};
