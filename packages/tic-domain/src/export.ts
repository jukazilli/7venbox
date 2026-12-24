export const RULE_VERSION = 'tic-domain@0.1.0';

export interface ExportFact {
  readonly label: string;
  readonly value: string;
}

export interface ToolExportSnapshot {
  readonly title: string;
  readonly modeLabel: string;
  readonly primaryLabel: string;
  readonly primaryValue: string;
  readonly context: string;
  readonly premises: readonly string[];
  readonly facts: readonly ExportFact[];
  readonly tableHeaders?: readonly string[];
  readonly tableRows?: readonly (readonly string[])[];
  readonly ruleVersion: string;
  readonly generatedAtIso: string;
}

export type HoursExportSnapshot = ToolExportSnapshot;

const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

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
  pushRow(['Versão da regra', snapshot.ruleVersion]);
  pushRow(['Gerado em', snapshot.generatedAtIso]);

  if (snapshot.premises.length > 0) {
    lines.push('');
    pushRow(['Premissas']);
    for (const premise of snapshot.premises) {
      pushRow([premise]);
    }
  }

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

  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/**
 * Builds a clean pt-BR plain-text summary suitable for clipboard copy and WhatsApp sharing.
 */
export function buildPlainTextSummary(snapshot: HoursExportSnapshot): string {
  const lines: string[] = [
    `${snapshot.title} (${snapshot.modeLabel})`,
    `${snapshot.primaryLabel}: ${snapshot.primaryValue}`,
    snapshot.context,
  ];

  if (snapshot.facts.length > 0) {
    lines.push('');
    for (const fact of snapshot.facts) {
      lines.push(`${fact.label}: ${fact.value}`);
    }
  }

  if (snapshot.tableHeaders && snapshot.tableRows && snapshot.tableRows.length > 0) {
    lines.push('');
    for (const row of snapshot.tableRows) {
      lines.push(row.join(' | '));
    }
  }

  if (snapshot.premises.length > 0) {
    lines.push('');
    lines.push(...snapshot.premises);
  }

  lines.push('');
  lines.push(`Calculado com Tic (${snapshot.ruleVersion}).`);
  return lines.join('\n');
}
