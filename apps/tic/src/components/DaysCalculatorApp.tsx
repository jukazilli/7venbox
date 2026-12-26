import { useEffect, useMemo, useState } from 'react';
import {
  DomainError,
  RULE_VERSION,
  countDays,
  createDefaultCalendar,
  formatCivilDatePtBr,
  shiftDate,
  summarizeBlockedDays,
  summarizeCalendarPremise,
  type CivilCalendarConfig,
  type ShiftDirection,
  type ShiftKind,
  type ToolExportSnapshot,
} from '@7venbox/tic-domain';
import {
  Button,
  CalendarOptions,
  Disclosure,
  ExportPanel,
  Field,
  ResultSummary,
} from '@7venbox/ui';
import { hoursExportHandlers } from '../lib/exporters.ts';
import { saveCalendarHandoff } from '../lib/handoff.ts';
import { LocalDraftControl } from './LocalDraftControl.tsx';
import { SaveActivityControl } from './SaveActivityControl.tsx';
import { TicToolSidebar } from './TicToolSidebar.tsx';
import { ToolRatingWidget } from './ToolRatingWidget.tsx';

interface DaysDraft {
  readonly mode: DaysMode;
  readonly calendar: CivilCalendarConfig;
  readonly fromDate: string;
  readonly toDate: string;
  readonly includeFrom: boolean;
  readonly includeTo: boolean;
  readonly originDate: string;
  readonly amount: string;
  readonly direction: ShiftDirection;
  readonly kind: ShiftKind;
}

export type DaysMode = 'contar' | 'encontrar';

const MODES: readonly {
  readonly id: DaysMode;
  readonly label: string;
  readonly question: string;
}[] = [
  { id: 'contar', label: 'Contar dias', question: 'Entre quais datas?' },
  {
    id: 'encontrar',
    label: 'Encontrar uma data',
    question: 'Que dia será depois ou antes de uma quantidade de dias?',
  },
];

const ALLOWLISTED_MODES = new Set<string>(MODES.map((m) => m.id));

function parseModeFromUrl(): DaysMode {
  if (typeof window === 'undefined') {
    return 'contar';
  }
  const param = new URLSearchParams(window.location.search).get('modo');
  if (param && ALLOWLISTED_MODES.has(param)) {
    return param as DaysMode;
  }
  return 'contar';
}

function nowIso(): string {
  return new Date().toISOString();
}

export function DaysCalculatorApp() {
  const [mode, setMode] = useState<DaysMode>('contar');
  const [calendar, setCalendar] = useState<CivilCalendarConfig>(() => createDefaultCalendar());

  // Mode 1: count days between two dates (T03)
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [includeFrom, setIncludeFrom] = useState(true);
  const [includeTo, setIncludeTo] = useState(true);

  // Mode 2: shift date forward or backward (T04)
  const [originDate, setOriginDate] = useState('');
  const [amount, setAmount] = useState('');
  const [direction, setDirection] = useState<ShiftDirection>('after');
  const [kind, setKind] = useState<ShiftKind>('useful');

  useEffect(() => {
    setMode(parseModeFromUrl());
  }, []);

  function selectMode(nextMode: DaysMode): void {
    setMode(nextMode);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      // Only allowlisted mode param is synced; user dates never enter the URL.
      url.search = nextMode === 'contar' ? '' : `?modo=${nextMode}`;
      window.history.replaceState(null, '', url.pathname + url.search);
    }
  }

  const activeMeta = MODES.find((m) => m.id === mode) ?? MODES[0];
  const premiseSummary = useMemo(() => summarizeCalendarPremise(calendar), [calendar]);

  // Live evaluation: T03 (Contar dias)
  const countEval = useMemo(() => {
    if (fromDate.trim() === '' || toDate.trim() === '') {
      return { status: 'incomplete' as const, result: null, error: null };
    }
    try {
      const result = countDays({
        from: fromDate,
        to: toDate,
        includeFrom,
        includeTo,
        calendar,
      });
      return { status: 'valid' as const, result, error: null };
    } catch (err) {
      const message = err instanceof DomainError ? err.message : 'Revise as datas informadas.';
      return { status: 'invalid' as const, result: null, error: message };
    }
  }, [fromDate, toDate, includeFrom, includeTo, calendar]);

  // Live evaluation: T04 (Encontrar uma data)
  const shiftEval = useMemo(() => {
    if (originDate.trim() === '' || amount.trim() === '') {
      return { status: 'incomplete' as const, result: null, error: null };
    }
    try {
      const result = shiftDate({
        date: originDate,
        amount,
        direction,
        kind,
        calendar,
      });
      return { status: 'valid' as const, result, error: null };
    } catch (err) {
      const message =
        err instanceof DomainError ? err.message : 'Revise a data e a quantidade de dias.';
      return { status: 'invalid' as const, result: null, error: message };
    }
  }, [originDate, amount, direction, kind, calendar]);

  const blockedSummary = useMemo(
    () => (countEval.result ? summarizeBlockedDays(countEval.result.blocked) : null),
    [countEval.result],
  );

  const countSnapshot: ToolExportSnapshot | null =
    countEval.result && blockedSummary
      ? {
          toolId: 'dias',
          toolPath: '/contador-de-dias',
          title: 'Contador de dias úteis',
          modeLabel: 'Contar dias',
          primaryLabel: 'Entre as datas escolhidas são',
          primaryValue: `${countEval.result.usefulDays} ${countEval.result.usefulDays === 1 ? 'dia útil' : 'dias úteis'}`,
          context: `${countEval.result.totalDays} ${countEval.result.totalDays === 1 ? 'dia corrido' : 'dias corridos'}. ${includeFrom && includeTo ? 'Incluindo as duas datas.' : 'Conforme extremidades selecionadas.'}`,
          premises: [
            premiseSummary,
            'Contagem civil de datas; não substitui regras de prazos judiciais, processuais ou fiscais.',
          ],
          facts: [
            { label: 'Data inicial', value: formatCivilDatePtBr(countEval.result.from) },
            { label: 'Data final', value: formatCivilDatePtBr(countEval.result.to) },
            { label: 'Dias úteis', value: String(countEval.result.usefulDays) },
            { label: 'Dias corridos', value: String(countEval.result.totalDays) },
            {
              label: 'Feriados e datas extras',
              value: String(blockedSummary.highlights.length),
            },
            {
              label: 'Finais de semana / dias não úteis',
              value: String(blockedSummary.weekdayOnlyCount),
            },
          ],
          ...(blockedSummary.highlights.length > 0
            ? {
                tableHeaders: ['Data', 'Dia da semana', 'Feriado / motivo', 'No próximo ano'],
                tableRows: blockedSummary.highlights.map((item) => [
                  item.datePtBr,
                  item.weekdayLabel,
                  item.reasonLabel,
                  item.nextYearLabel,
                ]),
              }
            : {}),
          ruleVersion: RULE_VERSION,
          generatedAtIso: nowIso(),
        }
      : null;

  const shiftSnapshot: ToolExportSnapshot | null = shiftEval.result
    ? {
        toolId: 'dias',
        toolPath: '/contador-de-dias',
        title: 'Contador de dias úteis',
        modeLabel: 'Encontrar uma data',
        primaryLabel: 'A data será',
        primaryValue: shiftEval.result.resultDateLongPtBr,
        context: `${shiftEval.result.amount} ${shiftEval.result.kind === 'useful' ? (shiftEval.result.amount === 1 ? 'dia útil' : 'dias úteis') : shiftEval.result.amount === 1 ? 'dia corrido' : 'dias corridos'} ${shiftEval.result.direction === 'before' ? 'antes' : 'depois'} de ${formatCivilDatePtBr(shiftEval.result.sourceDate)}.`,
        premises: [
          shiftEval.result.kind === 'useful'
            ? premiseSummary
            : 'Dias corridos ignoram finais de semana e feriados.',
          'Contagem civil de datas; não substitui regras de prazos judiciais, processuais ou fiscais.',
        ],
        facts: [
          { label: 'Data de referência', value: formatCivilDatePtBr(shiftEval.result.sourceDate) },
          { label: 'Data encontrada', value: shiftEval.result.resultDatePtBr },
          { label: 'Quantidade', value: String(shiftEval.result.amount) },
          { label: 'Direção', value: shiftEval.result.direction === 'before' ? 'Antes' : 'Depois' },
          {
            label: 'Tipo de contagem',
            value: shiftEval.result.kind === 'useful' ? 'Dias úteis' : 'Dias corridos',
          },
        ],
        ruleVersion: RULE_VERSION,
        generatedAtIso: nowIso(),
      }
    : null;

  return (
    <div className="tic-workspace">
      <TicToolSidebar
        activeModule="days"
        activeMode={mode}
        onSelectMode={(next) => {
          if (next === 'contar' || next === 'encontrar') {
            selectMode(next);
          }
        }}
      />

      <div className="tic-tool-shell">
        <div className="tic-tool-head">
          <h1 className="tic-h1">Contador de dias úteis</h1>
          <p className="tic-tool-head__question">{activeMeta?.question}</p>
          <nav className="tic-mobile-modes" aria-label="Outra forma de calcular datas">
            <div className="tic-mode-strip">
              {MODES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="tic-mode-pill"
                  aria-current={mode === item.id ? 'page' : undefined}
                  onClick={() => selectMode(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </nav>
        </div>

        <section className="tic-form-surface" aria-label={activeMeta?.label}>
          {mode === 'contar' ? (
            <>
              <div className="tic-field-pair">
                <Field
                  id="days-from"
                  label="Data inicial"
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
                <Field
                  id="days-to"
                  label="Data final"
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>

              <p className="tic-premise">{premiseSummary}</p>

              <Disclosure summary="Opções de contagem">
                <div
                  style={{ display: 'grid', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}
                >
                  <label className="tic-check">
                    <input
                      type="checkbox"
                      checked={includeFrom}
                      onChange={(e) => setIncludeFrom(e.target.checked)}
                    />
                    Contar a data inicial
                  </label>
                  <label className="tic-check">
                    <input
                      type="checkbox"
                      checked={includeTo}
                      onChange={(e) => setIncludeTo(e.target.checked)}
                    />
                    Contar a data final
                  </label>
                </div>
                <CalendarOptions idPrefix="days-count" value={calendar} onChange={setCalendar} />
              </Disclosure>

              {countEval.error ? (
                <p
                  className="tic-field__error"
                  role="alert"
                  style={{ marginTop: 'var(--space-4)' }}
                >
                  {countEval.error}
                </p>
              ) : null}

              <div aria-live="polite">
                {countEval.result && countSnapshot && blockedSummary ? (
                  <>
                    <ResultSummary
                      label="Entre as datas escolhidas são"
                      value={`${countEval.result.usefulDays} ${countEval.result.usefulDays === 1 ? 'dia útil' : 'dias úteis'}`}
                      context={`${countEval.result.totalDays} ${countEval.result.totalDays === 1 ? 'dia corrido' : 'dias corridos'}. ${includeFrom && includeTo ? 'Incluindo as duas datas.' : 'Conforme extremidades selecionadas.'}`}
                      facts={[
                        {
                          label: 'Dias corridos',
                          value: String(countEval.result.totalDays),
                        },
                        {
                          label: 'Feriados e datas extras',
                          value: String(blockedSummary.highlights.length),
                        },
                        {
                          label: 'Dias fora da semana útil',
                          value: String(blockedSummary.weekdayOnlyCount),
                        },
                      ]}
                      details={
                        blockedSummary.highlights.length > 0 ? (
                          <div className="tic-detail-table-wrap">
                            <table className="tic-detail-table">
                              <thead>
                                <tr>
                                  <th>Data</th>
                                  <th>Dia da semana</th>
                                  <th>Feriado / motivo</th>
                                  <th>No próximo ano</th>
                                </tr>
                              </thead>
                              <tbody>
                                {blockedSummary.highlights.map((item) => (
                                  <tr key={item.date}>
                                    <td>{item.datePtBr}</td>
                                    <td>{item.weekdayLabel}</td>
                                    <td>{item.reasonLabel}</td>
                                    <td>{item.nextYearLabel}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                            {blockedSummary.weekdayOnlyCount > 0 ? (
                              <p className="tic-premise">
                                Mais {blockedSummary.weekdayOnlyCount}{' '}
                                {blockedSummary.weekdayOnlyCount === 1 ? 'dia' : 'dias'} fora da
                                semana útil selecionada (não listados para manter o resumo
                                objetivo).
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <p className="tic-premise">
                            Nenhum feriado ou data extra excluída no período;{' '}
                            {blockedSummary.weekdayOnlyCount}{' '}
                            {blockedSummary.weekdayOnlyCount === 1 ? 'dia ficou' : 'dias ficaram'}{' '}
                            fora da semana útil selecionada.
                          </p>
                        )
                      }
                      actions={
                        <>
                          <ExportPanel snapshot={countSnapshot} handlers={hoursExportHandlers} />
                          <div className="tic-actions-row">
                            <Button
                              content="text"
                              variant="tertiary"
                              label="Usar este calendário no Planejador de prazos"
                              onClick={() => {
                                saveCalendarHandoff({
                                  calendar,
                                  startDate: fromDate,
                                  sourceLabel: 'Contador de dias',
                                });
                                window.location.assign('/planejador-de-prazos');
                              }}
                            />
                          </div>
                        </>
                      }
                    />
                    <SaveActivityControl
                      toolId="dias"
                      ruleVersion={RULE_VERSION}
                      defaultTitle={`Dias úteis: ${countEval.result.usefulDays} dias`}
                      snapshot={{
                        mode: 'contar',
                        summary: `${countEval.result.usefulDays} dias úteis (${countEval.result.totalDays} corridos)`,
                        usefulDays: countEval.result.usefulDays,
                        totalDays: countEval.result.totalDays,
                      }}
                    />
                    <ToolRatingWidget
                      toolId="dias"
                      resultEventId={`dias-contar-${countEval.result.usefulDays}-${countEval.result.totalDays}`}
                    />
                  </>
                ) : null}
              </div>

              <div className="tic-utility-row" role="group" aria-label="Exemplos e limpeza">
                <Button
                  content="text"
                  variant="tertiary"
                  label="Usar exemplo"
                  onClick={() => {
                    setFromDate('2026-12-24');
                    setToDate('2026-12-28');
                    setIncludeFrom(true);
                    setIncludeTo(true);
                    setCalendar(createDefaultCalendar());
                  }}
                />
                <Button
                  content="text"
                  variant="tertiary"
                  label="Limpar campos"
                  onClick={() => {
                    setFromDate('');
                    setToDate('');
                  }}
                />
              </div>
            </>
          ) : null}

          {mode === 'encontrar' ? (
            <>
              <div className="tic-form-grid">
                <div className="tic-field-pair">
                  <Field
                    id="shift-date"
                    label="Data de referência"
                    type="date"
                    value={originDate}
                    onChange={(e) => setOriginDate(e.target.value)}
                  />
                  <Field
                    id="shift-amount"
                    label="Quantos dias?"
                    type="text"
                    inputMode="numeric"
                    placeholder="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>
                <div className="tic-field-pair">
                  <div className="tic-field">
                    <label className="tic-field__label" htmlFor="shift-direction">
                      Quando?
                    </label>
                    <select
                      id="shift-direction"
                      className="tic-select"
                      value={direction}
                      onChange={(e) =>
                        setDirection(e.target.value === 'before' ? 'before' : 'after')
                      }
                    >
                      <option value="after">Depois</option>
                      <option value="before">Antes</option>
                    </select>
                  </div>
                  <div className="tic-field">
                    <label className="tic-field__label" htmlFor="shift-kind">
                      Quais dias?
                    </label>
                    <select
                      id="shift-kind"
                      className="tic-select"
                      value={kind}
                      onChange={(e) =>
                        setKind(e.target.value === 'calendar' ? 'calendar' : 'useful')
                      }
                    >
                      <option value="useful">Dias úteis</option>
                      <option value="calendar">Dias corridos</option>
                    </select>
                  </div>
                </div>
              </div>

              <p className="tic-premise">
                {kind === 'useful'
                  ? premiseSummary
                  : 'Dias corridos ignoram finais de semana e feriados.'}
              </p>

              <Disclosure summary="Opções de contagem">
                <CalendarOptions idPrefix="days-shift" value={calendar} onChange={setCalendar} />
              </Disclosure>

              {shiftEval.error ? (
                <p
                  className="tic-field__error"
                  role="alert"
                  style={{ marginTop: 'var(--space-4)' }}
                >
                  {shiftEval.error}
                </p>
              ) : null}

              <div aria-live="polite">
                {shiftEval.result && shiftSnapshot ? (
                  <>
                    <ResultSummary
                      label="A data será"
                      value={shiftEval.result.resultDateLongPtBr}
                      context={`${shiftEval.result.amount} ${shiftEval.result.kind === 'useful' ? (shiftEval.result.amount === 1 ? 'dia útil' : 'dias úteis') : shiftEval.result.amount === 1 ? 'dia corrido' : 'dias corridos'} ${shiftEval.result.direction === 'before' ? 'antes' : 'depois'} de ${formatCivilDatePtBr(shiftEval.result.sourceDate)}.`}
                      facts={[
                        {
                          label: 'Data de referência',
                          value: formatCivilDatePtBr(shiftEval.result.sourceDate),
                        },
                        { label: 'Data em formato curto', value: shiftEval.result.resultDatePtBr },
                      ]}
                      actions={
                        <>
                          <ExportPanel snapshot={shiftSnapshot} handlers={hoursExportHandlers} />
                          <div className="tic-actions-row">
                            <Button
                              content="text"
                              variant="tertiary"
                              label="Usar este calendário no Planejador de prazos"
                              onClick={() => {
                                saveCalendarHandoff({
                                  calendar,
                                  startDate: originDate,
                                  sourceLabel: 'Contador de dias',
                                });
                                window.location.assign('/planejador-de-prazos');
                              }}
                            />
                          </div>
                        </>
                      }
                    />
                    <SaveActivityControl
                      toolId="dias"
                      ruleVersion={RULE_VERSION}
                      defaultTitle={`Data encontrada: ${shiftEval.result.resultDatePtBr}`}
                      snapshot={{
                        mode: 'encontrar',
                        summary: `${shiftEval.result.resultDateLongPtBr}`,
                        resultDate: shiftEval.result.resultDatePtBr,
                      }}
                    />
                    <ToolRatingWidget
                      toolId="dias"
                      resultEventId={`dias-shift-${shiftEval.result.amount}-${shiftEval.result.direction}`}
                    />
                  </>
                ) : null}
              </div>

              <div className="tic-utility-row" role="group" aria-label="Exemplos e limpeza">
                <Button
                  content="text"
                  variant="tertiary"
                  label="Usar exemplo"
                  onClick={() => {
                    setOriginDate('2026-12-24');
                    setAmount('1');
                    setDirection('after');
                    setKind('useful');
                    setCalendar(createDefaultCalendar());
                  }}
                />
                <Button
                  content="text"
                  variant="tertiary"
                  label="Limpar campos"
                  onClick={() => {
                    setOriginDate('');
                    setAmount('');
                  }}
                />
              </div>
            </>
          ) : null}

          <LocalDraftControl<DaysDraft>
            toolId="dias"
            getSnapshot={() => ({
              mode,
              calendar,
              fromDate,
              toDate,
              includeFrom,
              includeTo,
              originDate,
              amount,
              direction,
              kind,
            })}
            onRestore={(draft) => {
              if (draft.mode === 'contar' || draft.mode === 'encontrar') {
                selectMode(draft.mode);
              }
              if (draft.calendar) {
                setCalendar(draft.calendar);
              }
              setFromDate(draft.fromDate ?? '');
              setToDate(draft.toDate ?? '');
              setIncludeFrom(draft.includeFrom ?? true);
              setIncludeTo(draft.includeTo ?? true);
              setOriginDate(draft.originDate ?? '');
              setAmount(draft.amount ?? '');
              setDirection(draft.direction === 'before' ? 'before' : 'after');
              setKind(draft.kind === 'calendar' ? 'calendar' : 'useful');
            }}
          />

          <p className="tic-premise">
            Contagem civil feita neste navegador, sem cadastro e sem enviar suas datas.
          </p>
        </section>
      </div>
    </div>
  );
}
