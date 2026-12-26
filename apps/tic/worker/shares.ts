export interface ShareFact {
  readonly label: string;
  readonly value: string;
}

export interface ShareSecondaryTable {
  readonly title: string;
  readonly headers: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

export interface ShareSnapshotPayload {
  readonly toolId: string;
  readonly toolPath: string;
  readonly title: string;
  readonly modeLabel: string;
  readonly primaryLabel: string;
  readonly primaryValue: string;
  readonly context: string;
  readonly premises: readonly string[];
  readonly facts: readonly ShareFact[];
  readonly tableHeaders?: readonly string[];
  readonly tableRows?: readonly (readonly string[])[];
  readonly secondaryTable?: ShareSecondaryTable;
}

const MAX_JSON_BYTES = 32_000;
const MAX_ROWS = 250;
const MAX_COLS = 10;
const MAX_TEXT = 240;
const ALLOWED_TOOL_IDS = new Set(['horas', 'dias', 'prazos', 'capacidade', 'escalas']);
const SAFE_PATH_PATTERN = /^\/[a-z0-9\-/]*$/i;
const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

export const SHARE_RATE_LIMIT_10M = 20;
export const SHARE_RATE_LIMIT_24H = 60;

export function isShareRateLimited(recent10m: number, recent24h: number): boolean {
  return recent10m >= SHARE_RATE_LIMIT_10M || recent24h >= SHARE_RATE_LIMIT_24H;
}

function getPrimaryTableTitle(toolId: string): string {
  if (toolId === 'escalas') {
    return 'Por data e turno';
  }
  if (toolId === 'dias') {
    return 'Feriados no período';
  }
  return 'Detalhamento';
}

function neutralizeCsvCell(value: string): string {
  const safe = FORMULA_PREFIX_PATTERN.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function buildSharedCsv(snapshot: ShareSnapshotPayload): string {
  const lines: string[] = [];
  const pushRow = (cells: readonly string[]): void => {
    lines.push(cells.map((cell) => neutralizeCsvCell(cell)).join(';'));
  };

  pushRow([snapshot.title, snapshot.modeLabel]);
  pushRow([snapshot.primaryLabel, snapshot.primaryValue]);
  if (snapshot.context) {
    pushRow(['Resumo', snapshot.context]);
  }
  for (const fact of snapshot.facts) {
    pushRow([fact.label, fact.value]);
  }

  if (snapshot.secondaryTable && snapshot.secondaryTable.rows.length > 0) {
    lines.push('');
    pushRow([snapshot.secondaryTable.title]);
    pushRow(snapshot.secondaryTable.headers);
    for (const row of snapshot.secondaryTable.rows) {
      pushRow(row);
    }
  }

  if (snapshot.tableHeaders && snapshot.tableRows && snapshot.tableRows.length > 0) {
    lines.push('');
    pushRow([getPrimaryTableTitle(snapshot.toolId)]);
    pushRow(snapshot.tableHeaders);
    for (const row of snapshot.tableRows) {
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

  return `\uFEFF${lines.join('\r\n')}`;
}

function cleanString(value: unknown, maxLen = MAX_TEXT): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return '';
  }
  return trimmed.slice(0, maxLen);
}

function cleanStringList(raw: unknown, maxItems: number, maxLen = MAX_TEXT): string[] | null {
  if (!Array.isArray(raw) || raw.length > maxItems) {
    return null;
  }
  const out: string[] = [];
  for (const item of raw) {
    const cleaned = cleanString(item, maxLen);
    if (cleaned === null) {
      return null;
    }
    out.push(cleaned);
  }
  return out;
}

function cleanMatrix(raw: unknown, colCount: number): string[][] | null {
  if (!Array.isArray(raw) || raw.length > MAX_ROWS) {
    return null;
  }
  const rows: string[][] = [];
  for (const row of raw) {
    if (!Array.isArray(row) || row.length !== colCount) {
      return null;
    }
    const cells: string[] = [];
    for (const cell of row) {
      const cleaned = cleanString(cell, 160);
      if (cleaned === null) {
        return null;
      }
      cells.push(cleaned);
    }
    rows.push(cells);
  }
  return rows;
}

export function validateSharePayload(
  raw: Record<string, unknown> | null,
):
  | { readonly ok: true; readonly data: ShareSnapshotPayload }
  | { readonly ok: false; readonly error: string } {
  if (!raw) {
    return { ok: false, error: 'Dados inválidos para gerar o link.' };
  }

  let serializedSize = 0;
  try {
    serializedSize = new TextEncoder().encode(JSON.stringify(raw)).byteLength;
  } catch {
    return { ok: false, error: 'Dados inválidos para gerar o link.' };
  }
  if (serializedSize > MAX_JSON_BYTES) {
    return { ok: false, error: 'O resumo excede o tamanho máximo para link compartilhável.' };
  }

  const snapshot =
    typeof raw.snapshot === 'object' && raw.snapshot !== null && !Array.isArray(raw.snapshot)
      ? (raw.snapshot as Record<string, unknown>)
      : raw;

  const rawToolId =
    cleanString(raw.toolId ?? snapshot.toolId ?? 'escalas', 32)?.toLowerCase() ?? '';
  const toolId = ALLOWED_TOOL_IDS.has(rawToolId) ? rawToolId : 'escalas';

  const rawPath = cleanString(snapshot.toolPath, 120) ?? defaultToolPath(toolId);
  const toolPath = SAFE_PATH_PATTERN.test(rawPath) ? rawPath : defaultToolPath(toolId);

  const title = cleanString(snapshot.title, 120);
  const modeLabel = cleanString(snapshot.modeLabel, 80);
  const primaryLabel = cleanString(snapshot.primaryLabel, 100);
  const primaryValue = cleanString(snapshot.primaryValue, 80);
  const context = cleanString(snapshot.context, 360) ?? '';

  if (!title || !modeLabel || !primaryLabel || !primaryValue) {
    return { ok: false, error: 'Resumo incompleto para gerar o link compartilhável.' };
  }

  const premises = cleanStringList(snapshot.premises ?? [], 10, 260);
  if (premises === null) {
    return { ok: false, error: 'Observações inválidas no resumo.' };
  }

  const rawFacts = snapshot.facts ?? [];
  if (!Array.isArray(rawFacts) || rawFacts.length > 20) {
    return { ok: false, error: 'Itens de resumo inválidos.' };
  }
  const facts: ShareFact[] = [];
  for (const item of rawFacts) {
    if (typeof item !== 'object' || item === null) {
      return { ok: false, error: 'Item de resumo inválido.' };
    }
    const obj = item as Record<string, unknown>;
    const label = cleanString(obj.label, 80);
    const value = cleanString(obj.value, 120);
    if (!label || value === null) {
      return { ok: false, error: 'Item de resumo inválido.' };
    }
    facts.push({ label, value });
  }

  let tableHeaders: string[] | undefined;
  let tableRows: string[][] | undefined;
  if (snapshot.tableHeaders !== undefined && snapshot.tableRows !== undefined) {
    const headers = cleanStringList(snapshot.tableHeaders, MAX_COLS, 60);
    if (!headers || headers.length === 0) {
      return { ok: false, error: 'Cabeçalhos da tabela inválidos.' };
    }
    const rows = cleanMatrix(snapshot.tableRows, headers.length);
    if (!rows) {
      return { ok: false, error: 'Linhas da tabela inválidas.' };
    }
    tableHeaders = headers;
    tableRows = rows;
  }

  let secondaryTable: ShareSecondaryTable | undefined;
  if (snapshot.secondaryTable !== undefined) {
    if (typeof snapshot.secondaryTable !== 'object' || snapshot.secondaryTable === null) {
      return { ok: false, error: 'Tabela complementar inválida.' };
    }
    const sec = snapshot.secondaryTable as Record<string, unknown>;
    const secTitle = cleanString(sec.title, 100);
    const secHeaders = cleanStringList(sec.headers, MAX_COLS, 60);
    if (!secTitle || !secHeaders || secHeaders.length === 0) {
      return { ok: false, error: 'Cabeçalhos da tabela complementar inválidos.' };
    }
    const secRows = cleanMatrix(sec.rows, secHeaders.length);
    if (!secRows) {
      return { ok: false, error: 'Linhas da tabela complementar inválidas.' };
    }
    secondaryTable = { title: secTitle, headers: secHeaders, rows: secRows };
  }

  return {
    ok: true,
    data: {
      toolId,
      toolPath,
      title,
      modeLabel,
      primaryLabel,
      primaryValue,
      context,
      premises,
      facts,
      ...(tableHeaders && tableRows ? { tableHeaders, tableRows } : {}),
      ...(secondaryTable ? { secondaryTable } : {}),
    },
  };
}

function defaultToolPath(toolId: string): string {
  switch (toolId) {
    case 'horas':
      return '/calculadora-de-horas';
    case 'dias':
      return '/contador-de-dias';
    case 'prazos':
      return '/planejador-de-prazos';
    case 'capacidade':
      return '/calculadora-de-capacidade';
    default:
      return '/planejador-de-escalas';
  }
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatDatePtBr(iso: string, withTime = false): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
      timeZone: 'America/Sao_Paulo',
    }).format(date);
  } catch {
    return date.toLocaleDateString('pt-BR');
  }
}

function renderResponsiveTable(
  headers: readonly string[],
  rows: readonly (readonly string[])[],
  id: string,
): string {
  const thead = headers.map((h) => `<th scope="col">${escapeHtml(h)}</th>`).join('');
  const tbody = rows
    .map((row) => {
      const searchKey = escapeHtml(
        row
          .join(' ')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase(),
      );
      const cells = row
        .map((cell, idx) => {
          const offClass = cell.trim() === 'Folga' ? ' class="cell-off"' : '';
          return `<td data-label="${escapeHtml(headers[idx] ?? '')}"${offClass}>${escapeHtml(cell)}</td>`;
        })
        .join('');
      return `<tr data-search="${searchKey}">${cells}</tr>`;
    })
    .join('');

  return `<div class="table-wrap"><table class="data-table" id="${escapeHtml(id)}"><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table></div>`;
}

export interface RenderSharedHtmlOptions {
  readonly snapshot: ShareSnapshotPayload;
  readonly origin: string;
  readonly shareUrl: string;
  readonly csvUrl?: string;
  readonly createdAtIso: string;
  readonly expiresAtIso: string;
}

/**
 * Renders a standalone, mobile-first, noindex shared result page for WhatsApp links.
 * Strictly ZERO AdSense scripts (Google Publisher Policies / IVT safe) and strict HTML escaping.
 */
export function renderSharedResultHtml({
  snapshot,
  origin,
  shareUrl,
  csvUrl,
  createdAtIso,
  expiresAtIso,
}: RenderSharedHtmlOptions): string {
  const ogTitle = `${snapshot.title} (${snapshot.modeLabel}) | Tic`;
  const ogDesc = `${snapshot.primaryLabel}: ${snapshot.primaryValue}. Clique para conferir o resumo completo.`;
  const toolUrl = `${origin}${snapshot.toolPath}`;
  const createdLabel = formatDatePtBr(createdAtIso, true);
  const expiresLabel = formatDatePtBr(expiresAtIso, false);

  const whatsappText = `${snapshot.title} (${snapshot.modeLabel})\n${snapshot.primaryLabel}: ${snapshot.primaryValue}\n\nConfira aqui: ${shareUrl}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const factsHtml =
    snapshot.facts.length > 0
      ? `<dl class="facts">${snapshot.facts
          .map(
            (fact) =>
              `<div class="fact"><dt>${escapeHtml(fact.label)}</dt><dd>${escapeHtml(fact.value)}</dd></div>`,
          )
          .join('')}</dl>`
      : '';

  const primaryHeaders = snapshot.tableHeaders;
  const primaryRows = snapshot.tableRows;
  const hasTable = Boolean(
    primaryHeaders && primaryRows && primaryHeaders.length > 0 && primaryRows.length > 0,
  );

  const secondaryTable = snapshot.secondaryTable;
  const hasSecondary = Boolean(
    secondaryTable && secondaryTable.headers.length > 0 && secondaryTable.rows.length > 0,
  );

  const searchHtml =
    hasTable || hasSecondary
      ? `<div class="search-box">
           <label for="row-filter">Encontrar meu nome ou data</label>
           <input id="row-filter" type="search" placeholder="Digite um nome, data ou horário" autocomplete="off" />
           <p id="filter-empty" class="empty-msg" hidden>Nenhum registro encontrado para essa busca.</p>
         </div>`
      : '';

  const primaryTableTitle = getPrimaryTableTitle(snapshot.toolId);
  const primaryTableHtml =
    primaryHeaders && primaryRows && primaryHeaders.length > 0 && primaryRows.length > 0
      ? `<section class="section" aria-label="${primaryTableTitle}">
         <h2>${primaryTableTitle}</h2>
         ${renderResponsiveTable(primaryHeaders, primaryRows, 'primary-table')}
       </section>`
      : '';

  const secondaryTableHtml =
    secondaryTable && secondaryTable.headers.length > 0 && secondaryTable.rows.length > 0
      ? `<section class="section" aria-label="${escapeHtml(secondaryTable.title)}">
         <h2>${escapeHtml(secondaryTable.title)}</h2>
         ${renderResponsiveTable(secondaryTable.headers, secondaryTable.rows, 'secondary-table')}
       </section>`
      : '';

  const premisesHtml =
    snapshot.premises.length > 0
      ? `<section class="section muted-section" aria-label="Observações">
           <h2>Observações</h2>
           <ul class="premises">${snapshot.premises.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
         </section>`
      : '';

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex,nofollow" />
  <meta name="referrer" content="no-referrer" />
  <title>${escapeHtml(ogTitle)}</title>
  <meta name="description" content="${escapeHtml(ogDesc)}" />
  <meta property="og:locale" content="pt_BR" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Tic" />
  <meta property="og:title" content="${escapeHtml(ogTitle)}" />
  <meta property="og:description" content="${escapeHtml(ogDesc)}" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="${escapeHtml(ogTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(ogDesc)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <style>
    :root {
      --bg: #f7f8f7;
      --surface: #ffffff;
      --text: #162724;
      --muted: #52625e;
      --accent: #176b58;
      --accent-soft: #e9f2ee;
      --line: #dce5e0;
      --border: #75857d;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.5;
    }
    .header {
      background: var(--surface);
      border-bottom: 1px solid var(--line);
    }
    .header-inner {
      max-width: 60rem;
      margin: 0 auto;
      padding: 0.875rem 1.25rem;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
    }
    .brand {
      font-size: 1.6rem;
      font-weight: 700;
      letter-spacing: -0.06em;
      color: var(--text);
      text-decoration: none;
    }
    .brand span { color: var(--accent); }
    .meta-pill {
      font-size: 0.8rem;
      color: var(--muted);
    }
    main {
      max-width: 60rem;
      margin: 0 auto;
      padding: 1.75rem 1.25rem 3.5rem;
      display: grid;
      gap: 1.75rem;
    }
    h1 {
      margin: 0;
      font-size: clamp(1.5rem, 4vw, 2.1rem);
      line-height: 1.2;
      letter-spacing: -0.03em;
    }
    h2 {
      margin: 0 0 0.75rem;
      font-size: 1.15rem;
      letter-spacing: -0.02em;
    }
    .subtitle {
      margin: 0.35rem 0 0;
      color: var(--muted);
      font-size: 0.92rem;
    }
    .hero-card {
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 1rem;
      padding: 1.5rem;
      display: grid;
      gap: 1rem;
    }
    .primary-label {
      margin: 0;
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--muted);
    }
    .primary-value {
      margin: 0.15rem 0 0.35rem;
      font-size: clamp(2.1rem, 7vw, 3rem);
      font-weight: 700;
      line-height: 1.1;
      letter-spacing: -0.04em;
      color: var(--accent);
      font-variant-numeric: tabular-nums;
    }
    .context {
      margin: 0;
      font-size: 0.95rem;
      color: var(--muted);
    }
    .facts {
      margin: 0;
      padding-top: 1rem;
      border-top: 1px solid var(--line);
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
      gap: 0.75rem 1.25rem;
    }
    .fact dt {
      font-size: 0.8rem;
      color: var(--muted);
    }
    .fact dd {
      margin: 0.1rem 0 0;
      font-size: 1rem;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 2.75rem;
      padding: 0 1.1rem;
      border-radius: 0.625rem;
      font: inherit;
      font-size: 0.9rem;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      border: 1px solid transparent;
    }
    .btn-primary {
      background: var(--accent);
      color: #ffffff;
    }
    .btn-primary:active { background: #0d4438; }
    .btn-secondary {
      background: var(--surface);
      color: var(--accent);
      border-color: var(--border);
    }
    .btn-secondary:active { background: var(--accent-soft); }
    .status-msg {
      margin: 0;
      font-size: 0.875rem;
      color: var(--accent);
      font-weight: 500;
    }
    .search-box {
      display: grid;
      gap: 0.4rem;
      max-width: 26rem;
    }
    .search-box label {
      font-size: 0.875rem;
      font-weight: 600;
    }
    .search-box input {
      width: 100%;
      min-height: 2.85rem;
      padding: 0.6rem 0.85rem;
      border: 1px solid var(--border);
      border-radius: 0.625rem;
      background: var(--surface);
      color: var(--text);
      font: inherit;
      font-size: 0.95rem;
    }
    .empty-msg {
      margin: 0.25rem 0 0;
      font-size: 0.875rem;
      color: var(--muted);
    }
    .section {
      padding-top: 1.25rem;
      border-top: 1px solid var(--line);
    }
    .table-wrap { overflow-x: auto; }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.92rem;
      font-variant-numeric: tabular-nums;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 0.75rem;
      overflow: hidden;
    }
    .data-table th, .data-table td {
      padding: 0.7rem 0.85rem;
      border-bottom: 1px solid var(--line);
      text-align: left;
      vertical-align: top;
    }
    .data-table th {
      background: var(--accent);
      color: #ffffff;
      font-size: 0.82rem;
      font-weight: 600;
    }
    .data-table tbody tr:nth-child(even) { background: var(--bg); }
    .data-table tbody tr:last-child td { border-bottom: 0; }
    .cell-off { color: var(--muted); font-style: italic; }
    .premises {
      margin: 0;
      padding-left: 1.2rem;
      color: var(--muted);
      font-size: 0.9rem;
      display: grid;
      gap: 0.35rem;
    }
    .cta-box {
      padding-top: 1.5rem;
      border-top: 1px solid var(--line);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }
    .cta-box p {
      margin: 0;
      color: var(--muted);
      font-size: 0.92rem;
    }
    .cta-box strong { color: var(--text); }
    @media (max-width: 640px) {
      .data-table { border: 0; background: transparent; }
      .data-table thead {
        position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0);
      }
      .data-table, .data-table tbody, .data-table tr, .data-table td {
        display: block; width: 100%;
      }
      .data-table tr {
        background: var(--surface) !important;
        border: 1px solid var(--line);
        border-radius: 0.75rem;
        padding: 0.75rem 0.9rem;
        margin-bottom: 0.65rem;
        display: grid;
        gap: 0.35rem;
      }
      .data-table td {
        padding: 0;
        border: 0;
        display: flex;
        justify-content: space-between;
        gap: 0.75rem;
      }
      .data-table td::before {
        content: attr(data-label);
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--muted);
        flex: none;
      }
    }
    @media print {
      body { background: #ffffff; }
      .actions, .search-box, .cta-box { display: none !important; }
      .header { border-bottom: 2px solid var(--accent); }
      main { padding: 1rem 0; max-width: none; }
      .hero-card { border-color: #cbd5d0; }
      .data-table th { background: #176b58 !important; color: #ffffff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <header class="header">
    <div class="header-inner">
      <a class="brand" href="${escapeHtml(origin)}/">tic<span>.</span></a>
      <span class="meta-pill">Link compartilhado · válido até ${escapeHtml(expiresLabel)}</span>
    </div>
  </header>
  <main>
    <div>
      <h1>${escapeHtml(snapshot.title)}</h1>
      <p class="subtitle">${escapeHtml(snapshot.modeLabel)} · Gerado em ${escapeHtml(createdLabel)}</p>
    </div>

    <section class="hero-card" aria-label="Resumo principal">
      <div>
        <p class="primary-label">${escapeHtml(snapshot.primaryLabel)}</p>
        <p class="primary-value">${escapeHtml(snapshot.primaryValue)}</p>
        <p class="context">${escapeHtml(snapshot.context)}</p>
      </div>
      ${factsHtml}
      <div class="actions">
        <a class="btn btn-primary" href="${escapeHtml(whatsappUrl)}" target="_blank" rel="noopener noreferrer">Reenviar no WhatsApp</a>
        <button type="button" class="btn btn-secondary" id="copy-link-btn">Copiar link</button>
        ${csvUrl ? `<a class="btn btn-secondary" href="${escapeHtml(csvUrl)}" download>Baixar planilha (.csv)</a>` : ''}
        <button type="button" class="btn btn-secondary" id="print-btn">Imprimir / Salvar PDF</button>
      </div>
      <p class="status-msg" id="action-status" role="status" aria-live="polite" hidden></p>
    </section>

    ${searchHtml}
    ${secondaryTableHtml}
    ${primaryTableHtml}
    ${premisesHtml}

    <section class="cta-box" aria-label="Criar sua própria escala ou cálculo">
      <div>
        <p><strong>Montado gratuitamente no Tic</strong></p>
        <p>Precisa ajustar datas, horas ou montar uma nova escala para sua equipe?</p>
      </div>
      <div class="actions">
        <a class="btn btn-primary" href="${escapeHtml(toolUrl)}">Abrir ferramenta grátis</a>
        <a class="btn btn-secondary" href="${escapeHtml(origin)}/blog">Ler guias</a>
      </div>
    </section>
  </main>
  <script>
    (function(){
      var statusEl = document.getElementById('action-status');
      function showStatus(text) {
        if (!statusEl) return;
        statusEl.textContent = text;
        statusEl.hidden = false;
      }
      var copyBtn = document.getElementById('copy-link-btn');
      if (copyBtn) {
        copyBtn.addEventListener('click', function() {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(window.location.href).then(function() {
              showStatus('Link copiado para enviar no grupo.');
            }).catch(function() { showStatus('Copie o endereço na barra do navegador.'); });
          } else {
            showStatus('Copie o endereço na barra do navegador.');
          }
        });
      }
      var printBtn = document.getElementById('print-btn');
      if (printBtn) {
        printBtn.addEventListener('click', function() { window.print(); });
      }
      var filterInput = document.getElementById('row-filter');
      var emptyMsg = document.getElementById('filter-empty');
      if (filterInput) {
        filterInput.addEventListener('input', function() {
          var q = filterInput.value.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().trim();
          var rows = document.querySelectorAll('tbody tr[data-search]');
          var visible = 0;
          rows.forEach(function(row) {
            var match = q === '' || (row.getAttribute('data-search') || '').indexOf(q) !== -1;
            row.style.display = match ? '' : 'none';
            if (match) visible++;
          });
          if (emptyMsg) emptyMsg.hidden = visible > 0 || q === '';
        });
      }
    })();
  </script>
</body>
</html>`;
}

export function renderSharedNotFoundHtml(origin: string): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex,nofollow" />
  <title>Link indisponível | Tic</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f7f8f7; color: #162724; display: grid; place-items: center; min-height: 100dvh; padding: 1.5rem; }
    main { max-width: 28rem; background: #ffffff; border: 1px solid #dce5e0; border-radius: 1rem; padding: 2rem; display: grid; gap: 1rem; }
    h1 { margin: 0; font-size: 1.5rem; }
    p { margin: 0; color: #52625e; }
    a { display: inline-flex; justify-content: center; align-items: center; min-height: 2.75rem; padding: 0 1.2rem; border-radius: 0.625rem; background: #176b58; color: #ffffff; font-weight: 600; text-decoration: none; }
  </style>
</head>
<body>
  <main>
    <h1>Este link expirou ou foi removido</h1>
    <p>Links compartilhados no Tic ficam ativos por 30 dias e podem ser revogados por quem os criou.</p>
    <a href="${escapeHtml(origin)}/">Voltar para o Tic</a>
  </main>
</body>
</html>`;
}
