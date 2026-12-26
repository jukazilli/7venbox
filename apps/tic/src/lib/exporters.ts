import type { CellObject, Row, Sheet } from 'write-excel-file/browser';
import {
  buildCsvContent,
  buildPlainTextSummary,
  formatExportDatePtBr,
  neutralizeSpreadsheetFormula,
  type ToolExportSnapshot,
} from '@7venbox/tic-domain';
import type { CreatedShareLink, ExportHandlers } from '@7venbox/ui';
import { createShareLink, isApiAutoProbeEnabled, revokeShareLink } from './api.ts';

function slugifyFilename(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function getPrimaryTableTitle(toolId?: string): string {
  if (toolId === 'escalas') {
    return 'Por data e turno';
  }
  if (toolId === 'dias') {
    return 'Feriados no período';
  }
  return 'Detalhamento';
}

function sanitizeSheetName(raw: string): string {
  return (
    raw
      .replace(/[\\/?*[\]:]/g, ' ')
      .trim()
      .slice(0, 31) || 'Dados'
  );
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

function isNumericOrDurationHeader(header: string): boolean {
  const normalized = header
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return (
    normalized.includes('horas') ||
    normalized.includes('total') ||
    normalized.includes('turnos') ||
    normalized.includes('dias') ||
    normalized.includes('saldo') ||
    normalized.includes('presentes') ||
    normalized.includes('exigidas') ||
    normalized.includes('falta')
  );
}

function computeColumnWidths(rows: readonly (readonly string[])[]): { width: number }[] {
  const colCount = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const widths: { width: number }[] = [];
  for (let col = 0; col < colCount; col += 1) {
    let longest = 10;
    for (const row of rows) {
      const len = (row[col] ?? '').length;
      if (len > longest) {
        longest = len;
      }
    }
    widths.push({ width: Math.min(44, Math.max(14, longest + 4)) });
  }
  return widths;
}

export async function exportCsv(snapshot: ToolExportSnapshot): Promise<void> {
  const content = buildCsvContent(snapshot);
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const filename = `tic-${slugifyFilename(snapshot.modeLabel)}.csv`;
  triggerDownload(blob, filename);
}

function buildStyledTableSheet(
  sheetName: string,
  headers: readonly string[],
  rows: readonly (readonly string[])[],
): Sheet<Blob> {
  const rightAlignedCols = headers.map((h) => isNumericOrDurationHeader(h));

  const headerRow: CellObject[] = headers.map((header, idx) => ({
    value: neutralizeSpreadsheetFormula(header),
    type: String,
    fontWeight: 'bold',
    textColor: '#FFFFFF',
    backgroundColor: '#176B58',
    borderColor: '#176B58',
    borderStyle: 'thin',
    align: rightAlignedCols[idx] ? 'right' : 'left',
    alignVertical: 'center',
    height: 26,
    wrap: true,
  }));

  const dataRows: CellObject[][] = rows.map((row, rowIndex) =>
    row.map((cell, colIdx) => {
      const isOff = cell.trim() === 'Folga';
      return {
        value: neutralizeSpreadsheetFormula(cell),
        type: String,
        textColor: isOff ? '#52625E' : '#162724',
        ...(isOff ? { fontStyle: 'italic' as const } : {}),
        backgroundColor: rowIndex % 2 === 1 ? '#F7F8F7' : '#FFFFFF',
        borderColor: '#DCE5E0',
        borderStyle: 'thin',
        align: rightAlignedCols[colIdx] ? 'right' : 'left',
        alignVertical: 'center',
        wrap: true,
      };
    }),
  );

  const widths = computeColumnWidths([headers, ...rows]);

  return {
    sheet: sanitizeSheetName(sheetName),
    data: [headerRow, ...dataRows],
    columns: widths,
    stickyRowsCount: 1,
    ...(headers.length >= 5 ? { orientation: 'landscape' as const } : {}),
  };
}

export async function exportXlsx(snapshot: ToolExportSnapshot): Promise<void> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');

  const labelCell = (value: string): CellObject => ({
    value: neutralizeSpreadsheetFormula(value),
    type: String,
    fontWeight: 'bold',
    textColor: '#52625E',
    backgroundColor: '#F7F8F7',
    borderColor: '#DCE5E0',
    borderStyle: 'thin',
    alignVertical: 'center',
    wrap: true,
  });

  const valueCell = (value: string, emphasis = false): CellObject => ({
    value: neutralizeSpreadsheetFormula(value),
    type: String,
    ...(emphasis ? { fontWeight: 'bold' as const } : {}),
    textColor: emphasis ? '#176B58' : '#162724',
    backgroundColor: emphasis ? '#E9F2EE' : '#FFFFFF',
    borderColor: '#DCE5E0',
    borderStyle: 'thin',
    alignVertical: 'center',
    wrap: true,
  });

  const summaryData: Row[] = [
    [
      {
        value: neutralizeSpreadsheetFormula(`tic. | ${snapshot.title}`),
        type: String,
        fontWeight: 'bold',
        fontSize: 13,
        textColor: '#FFFFFF',
        backgroundColor: '#176B58',
        alignVertical: 'center',
        height: 30,
        columnSpan: 2,
      },
      null,
    ],
    [labelCell('Modo'), valueCell(snapshot.modeLabel)],
    [labelCell(snapshot.primaryLabel), valueCell(snapshot.primaryValue, true)],
    [labelCell('Resumo'), valueCell(snapshot.context)],
    [labelCell('Gerado em'), valueCell(formatExportDatePtBr(snapshot.generatedAtIso))],
  ];

  if (snapshot.facts.length > 0) {
    summaryData.push([]);
    summaryData.push([
      {
        value: 'Indicador',
        type: String,
        fontWeight: 'bold',
        textColor: '#FFFFFF',
        backgroundColor: '#162724',
        height: 22,
      },
      {
        value: 'Valor',
        type: String,
        fontWeight: 'bold',
        textColor: '#FFFFFF',
        backgroundColor: '#162724',
        align: 'right',
        height: 22,
      },
    ]);
    for (const fact of snapshot.facts) {
      summaryData.push([
        labelCell(fact.label),
        {
          ...valueCell(fact.value),
          align: 'right',
        },
      ]);
    }
  }

  if (snapshot.premises.length > 0) {
    summaryData.push([]);
    summaryData.push([
      {
        value: 'Observações',
        type: String,
        fontWeight: 'bold',
        textColor: '#162724',
        backgroundColor: '#E9F2EE',
        columnSpan: 2,
        height: 22,
      },
      null,
    ]);
    for (const premise of snapshot.premises) {
      summaryData.push([
        {
          value: neutralizeSpreadsheetFormula(premise),
          type: String,
          textColor: '#52625E',
          wrap: true,
          columnSpan: 2,
        },
        null,
      ]);
    }
  }

  const sheets: Sheet<Blob>[] = [
    {
      sheet: 'Resumo',
      data: summaryData,
      columns: [{ width: 30 }, { width: 48 }],
    },
  ];

  if (snapshot.tableHeaders && snapshot.tableRows && snapshot.tableRows.length > 0) {
    sheets.push(
      buildStyledTableSheet(
        getPrimaryTableTitle(snapshot.toolId),
        snapshot.tableHeaders,
        snapshot.tableRows,
      ),
    );
  }

  if (snapshot.secondaryTable && snapshot.secondaryTable.rows.length > 0) {
    sheets.push(
      buildStyledTableSheet(
        snapshot.secondaryTable.title,
        snapshot.secondaryTable.headers,
        snapshot.secondaryTable.rows,
      ),
    );
  }

  const filename = `tic-${slugifyFilename(snapshot.modeLabel)}.xlsx`;
  await writeXlsxFile(sheets, { fontFamily: 'Calibri', fontSize: 11 }).toFile(filename);
}

export async function exportPdf(snapshot: ToolExportSnapshot): Promise<void> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const maxCols = Math.max(
    snapshot.tableHeaders?.length ?? 0,
    snapshot.secondaryTable?.headers.length ?? 0,
  );
  const landscape = maxCols >= 5;
  const doc = new jsPDF({
    orientation: landscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const generatedLabel = formatExportDatePtBr(snapshot.generatedAtIso);
  let y = 16;

  // Branded header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(22, 39, 36);
  doc.text('tic', margin, y);
  const ticWidth = doc.getTextWidth('tic');
  doc.setTextColor(23, 107, 88);
  doc.text('.', margin + ticWidth, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(82, 98, 94);
  doc.text(`Gerado em ${generatedLabel}`, pageWidth - margin, y, { align: 'right' });
  y += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(22, 39, 36);
  doc.text(snapshot.title, margin, y);
  y += 5.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(82, 98, 94);
  doc.text(snapshot.modeLabel, margin, y);
  y += 6;

  doc.setDrawColor(220, 229, 224);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // Executive summary box
  const contextLines = doc.splitTextToSize(snapshot.context, contentWidth - 10) as string[];
  const factsRowHeight = snapshot.facts.length > 0 ? 13 : 0;
  const boxHeight = 19 + contextLines.length * 4.5 + factsRowHeight;

  doc.setFillColor(233, 242, 238);
  doc.setDrawColor(220, 229, 224);
  doc.roundedRect(margin, y, contentWidth, boxHeight, 2.5, 2.5, 'FD');

  let boxY = y + 6.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(82, 98, 94);
  doc.text(snapshot.primaryLabel, margin + 5, boxY);

  boxY += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(23, 107, 88);
  doc.text(snapshot.primaryValue, margin + 5, boxY);

  boxY += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(22, 39, 36);
  doc.text(contextLines, margin + 5, boxY);
  boxY += contextLines.length * 4.5 + 2.5;

  if (snapshot.facts.length > 0) {
    const colW = (contentWidth - 10) / snapshot.facts.length;
    snapshot.facts.forEach((fact, idx) => {
      const fx = margin + 5 + idx * colW;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(82, 98, 94);
      doc.text(fact.label, fx, boxY + 2);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(22, 39, 36);
      doc.text(fact.value, fx, boxY + 7);
    });
  }

  y += boxHeight + 8;

  const getLastAutoTableY = (): number => {
    const candidate = doc as unknown as { lastAutoTable?: { finalY?: number } };
    return candidate.lastAutoTable?.finalY ?? y;
  };

  const renderVectorTable = (
    heading: string,
    headers: readonly string[],
    rows: readonly (readonly string[])[],
  ): void => {
    if (y > pageHeight - 36) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(22, 39, 36);
    doc.text(heading, margin, y);
    y += 3;

    const columnStyles: Record<number, { halign: 'left' | 'right' }> = {};
    headers.forEach((h, idx) => {
      columnStyles[idx] = { halign: isNumericOrDurationHeader(h) ? 'right' : 'left' };
    });

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin, bottom: 16 },
      head: [headers.map((h) => h)],
      body: rows.map((r) => r.map((c) => c)),
      showHead: 'everyPage',
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 9,
        cellPadding: { top: 2.8, right: 3.2, bottom: 2.8, left: 3.2 },
        textColor: [22, 39, 36],
        lineColor: [220, 229, 224],
        lineWidth: 0.25,
        overflow: 'linebreak',
        valign: 'middle',
      },
      headStyles: {
        fillColor: [23, 107, 88],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        lineColor: [23, 107, 88],
      },
      alternateRowStyles: {
        fillColor: [247, 248, 247],
      },
      columnStyles,
      didParseCell(hookData) {
        if (hookData.section === 'body' && String(hookData.cell.raw ?? '').trim() === 'Folga') {
          hookData.cell.styles.textColor = [117, 133, 125];
          hookData.cell.styles.fontStyle = 'italic';
        }
      },
    });

    y = getLastAutoTableY() + 8;
  };

  if (snapshot.secondaryTable && snapshot.secondaryTable.rows.length > 0) {
    renderVectorTable(
      snapshot.secondaryTable.title,
      snapshot.secondaryTable.headers,
      snapshot.secondaryTable.rows,
    );
  }

  if (snapshot.tableHeaders && snapshot.tableRows && snapshot.tableRows.length > 0) {
    renderVectorTable(
      getPrimaryTableTitle(snapshot.toolId),
      snapshot.tableHeaders,
      snapshot.tableRows,
    );
  }

  if (snapshot.premises.length > 0) {
    if (y > pageHeight - 28) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(22, 39, 36);
    doc.text('Observações', margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(82, 98, 94);
    for (const premise of snapshot.premises) {
      const wrapped = doc.splitTextToSize(`• ${premise}`, contentWidth) as string[];
      if (y + wrapped.length * 4.2 > pageHeight - 14) {
        doc.addPage();
        y = 18;
      }
      doc.text(wrapped, margin, y);
      y += wrapped.length * 4.2 + 1;
    }
  }

  // Page footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(220, 229, 224);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 10.5, pageWidth - margin, pageHeight - 10.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(82, 98, 94);
    doc.text('tic.satortenet.com · Documento gerado automaticamente', margin, pageHeight - 6);
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - margin, pageHeight - 6, {
      align: 'right',
    });
  }

  const filename = `tic-${slugifyFilename(snapshot.modeLabel)}.pdf`;
  doc.save(filename);
}

export async function copySummary(snapshot: ToolExportSnapshot): Promise<boolean> {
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
  snapshot: ToolExportSnapshot,
  shareUrl?: string,
): 'shared' | 'opened' | 'cancelled' | 'error' {
  const text = shareUrl
    ? `*${snapshot.title}* (${snapshot.modeLabel})\n${snapshot.primaryLabel}: *${snapshot.primaryValue}*\n\nAcesse o resultado completo:\n${shareUrl}`
    : buildPlainTextSummary(snapshot);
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

async function handleCreateShareLink(
  snapshot: ToolExportSnapshot,
): Promise<CreatedShareLink | null> {
  if (!isApiAutoProbeEnabled()) {
    return null;
  }
  const res = await createShareLink(snapshot);
  if (!res.ok) {
    return null;
  }
  return res.data;
}

async function handleRevokeShareLink(token: string): Promise<boolean> {
  if (!isApiAutoProbeEnabled()) {
    return false;
  }
  const res = await revokeShareLink(token);
  return res.ok;
}

export const hoursExportHandlers: ExportHandlers = {
  onPdf: exportPdf,
  onXlsx: exportXlsx,
  onCsv: exportCsv,
  onCopy: copySummary,
  onWhatsApp: shareWhatsApp,
  onCreateShareLink: handleCreateShareLink,
  onRevokeShareLink: handleRevokeShareLink,
};
