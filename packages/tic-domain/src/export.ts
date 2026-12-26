export const RULE_VERSION = 'tic-domain@0.1.0';

export interface ExportFact {
  readonly label: string;
  readonly value: string;
}

export interface ExportSecondaryTable {
  readonly title: string;
  readonly headers: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

export interface ToolExportSnapshot {
  readonly toolId?: string;
  readonly toolPath?: string;
  readonly title: string;
  readonly modeLabel: string;
  readonly primaryLabel: string;
  readonly primaryValue: string;
  readonly context: string;
  readonly premises: readonly string[];
  readonly facts: readonly ExportFact[];
  readonly tableHeaders?: readonly string[];
  readonly tableRows?: readonly (readonly string[])[];
  readonly secondaryTable?: ExportSecondaryTable;
  readonly ruleVersion: string;
  readonly generatedAtIso: string;
}

export type HoursExportSnapshot = ToolExportSnapshot;

const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

/**
 * Formats an ISO timestamp in readable Brazilian Portuguese (America/Sao_Paulo when available).
 */
export function formatExportDatePtBr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Sao_Paulo',
    }).format(date);
  } catch {
    return date.toLocaleString('pt-BR');
  }
}

/**
 * Neutralizes spreadsheet formula injection in untrusted or dynamic cells.
 * Safe mathematical minus (U+2212) used for display durations is preserved only
 * when formatted explicitly; ASCII "-", "+", "=", "@", tab and CR are prefixed with "'".
 */
export function neutralizeSpreadsheetFormula(value: string): string {
  if (FORMULA_PREFIX_PATTERN.test(value)) {
    return `'${value}`;
  }
  return value;
}

function escapeCsvCell(value: string): string {
  const safe = neutralizeSpreadsheetFormula(value);
  if (safe.includes(';') || safe.includes('"') || safe.includes('\n') || safe.includes('\r')) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

/**
 * Generates UTF-8 BOM CSV with semicolon delimiter (Brazilian Excel convention).
 */
export function buildCsvContent(snapshot: HoursExportSnapshot): string {
  const lines: string[] = [];
  const pushRow = (cells: readonly string[]): void => {
    lines.push(cells.map(escapeCsvCell).join(';'));
  };

  pushRow(['Ferramenta', snapshot.title]);
  pushRow(['Modo', snapshot.modeLabel]);
  pushRow([snapshot.primaryLabel, snapshot.primaryValue]);
  pushRow(['Resumo', snapshot.context]);
  pushRow(['Gerado em', formatExportDatePtBr(snapshot.generatedAtIso)]);

  if (snapshot.facts.length > 0) {
    lines.push('');
    pushRow(['Item', 'Valor']);
    for (const fact of snapshot.facts) {
      pushRow([fact.label, fact.value]);
    }
  }

  if (snapshot.tableHeaders && snapshot.tableRows && snapshot.tableRows.length > 0) {
    lines.push('');
    pushRow(snapshot.tableHeaders);
    for (const row of snapshot.tableRows) {
      pushRow(row);
    }
  }

  if (snapshot.secondaryTable && snapshot.secondaryTable.rows.length > 0) {
    lines.push('');
    pushRow([snapshot.secondaryTable.title]);
    pushRow(snapshot.secondaryTable.headers);
    for (const row of snapshot.secondaryTable.rows) {
      pushRow(row);
    }
  }

  if (snapshot.premises.length > 0) {
    lines.push('');
    pushRow(['Observações']);
    for (const premise of snapshot.premises) {
      pushRow([premise]);
    }
  }

  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/**
 * Builds a clean pt-BR plain-text summary suitable for clipboard copy and WhatsApp sharing.
 */
export function buildPlainTextSummary(snapshot: HoursExportSnapshot): string {
  const lines: string[] = [
    `*${snapshot.title}* (${snapshot.modeLabel})`,
    `${snapshot.primaryLabel}: *${snapshot.primaryValue}*`,
    snapshot.context,
  ];

  if (snapshot.facts.length > 0) {
    lines.push('');
    for (const fact of snapshot.facts) {
      lines.push(`- ${fact.label}: ${fact.value}`);
    }
  }

  if (snapshot.tableHeaders && snapshot.tableRows && snapshot.tableRows.length > 0) {
    lines.push('');
    const maxPreviewRows = 30;
    for (const row of snapshot.tableRows.slice(0, maxPreviewRows)) {
      lines.push(row.join(' | '));
    }
    if (snapshot.tableRows.length > maxPreviewRows) {
      lines.push(`... e mais ${snapshot.tableRows.length - maxPreviewRows} linhas.`);
    }
  }

  if (snapshot.secondaryTable && snapshot.secondaryTable.rows.length > 0) {
    lines.push('');
    lines.push(`*${snapshot.secondaryTable.title}*`);
    for (const row of snapshot.secondaryTable.rows.slice(0, 20)) {
      lines.push(row.join(' | '));
    }
  }

  if (snapshot.premises.length > 0) {
    lines.push('');
    lines.push(...snapshot.premises);
  }

  lines.push('');
  lines.push('Calculado no Tic (tic.satortenet.com).');
  return lines.join('\n');
}
