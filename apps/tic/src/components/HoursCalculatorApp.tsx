import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DomainError,
  MAX_SUM_ROWS,
  MAX_WORK_DAYS,
  RULE_VERSION,
  calculateInterval,
  calculateWorkPeriod,
  convertHours,
  parseInteger,
  sumDurations,
  type DurationOperator,
  type HoursExportSnapshot,
} from '@7venbox/tic-domain';
import { Button, ExportPanel, Field, ResultSummary } from '@7venbox/ui';
import { hoursExportHandlers } from '../lib/exporters.ts';
import { saveEffortHandoff } from '../lib/handoff.ts';
import { LocalDraftControl } from './LocalDraftControl.tsx';
import { SaveActivityControl } from './SaveActivityControl.tsx';
import { TicToolSidebar } from './TicToolSidebar.tsx';
import { ToolRatingWidget } from './ToolRatingWidget.tsx';

interface HoursDraft {
  readonly mode: HoursMode;
  readonly workRows: readonly WorkDayState[];
  readonly sumRows: readonly SumRowState[];
  readonly intervalStart: string;
  readonly intervalEnd: string;
  readonly intervalPause: string;
  readonly intervalNextDay: boolean;
  readonly convertDirection: ConvertDirection;
  readonly convertDecimal: string;
  readonly convertHoursInput: string;
  readonly convertMinutesInput: string;
}

export type HoursMode = 'trabalhadas' | 'somar' | 'intervalo' | 'converter';
export type ConvertDirection = 'decimal-to-hm' | 'hm-to-decimal';

interface WorkDayState {
  readonly id: number;
  readonly start: string;
  readonly end: string;
  readonly pause: string;
  readonly nextDay: boolean;
}

interface SumRowState {
  readonly id: number;
  readonly operator: DurationOperator;
  readonly hours: string;
  readonly minutes: string;
}

const MODES: readonly {
  readonly id: HoursMode;
  readonly label: string;
  readonly title: string;
  readonly question: string;
}[] = [
  {
    id: 'trabalhadas',
    label: 'Horas trabalhadas',
    title: 'Calculadora de horas trabalhadas',
    question: 'Quantas horas você trabalhou?',
  },
  {
    id: 'somar',
    label: 'Somar e subtrair',
    title: 'Calculadora de horas',
    question: 'Quais tempos você quer somar ou subtrair?',
  },
  {
    id: 'intervalo',
    label: 'Entre horários',
    title: 'Tempo entre horários',
    question: 'Quanto tempo passou entre dois horários?',
  },
  {
    id: 'converter',
    label: 'Converter horas',
    title: 'Conversor de horas',
    question: 'O que você quer converter?',
  },
];

const ALLOWLISTED_MODES = new Set<string>(MODES.map((m) => m.id));

function parseModeFromUrl(): HoursMode {
  if (typeof window === 'undefined') {
    return 'trabalhadas';
  }
  const param = new URLSearchParams(window.location.search).get('modo');
  if (param && ALLOWLISTED_MODES.has(param)) {
    return param as HoursMode;
  }
  return 'trabalhadas';
}

function nowIso(): string {
  return new Date().toISOString();
}

export function HoursCalculatorApp() {
  const nextId = useRef(10);
  const allocId = (): number => {
    const id = nextId.current;
    nextId.current += 1;
    return id;
  };

  const [mode, setMode] = useState<HoursMode>('trabalhadas');

  // Mode 1: multi-day worked hours (Tic V13 default)
  const [workRows, setWorkRows] = useState<readonly WorkDayState[]>([
    { id: 1, start: '', end: '', pause: '01:00', nextDay: false },
  ]);
  const [removedWorkRow, setRemovedWorkRow] = useState<{
    readonly index: number;
    readonly row: WorkDayState;
  } | null>(null);

  // Mode 2: sum and subtract durations (T01)
  const [sumRows, setSumRows] = useState<readonly SumRowState[]>([
    { id: 2, operator: '+', hours: '', minutes: '' },
    { id: 3, operator: '+', hours: '', minutes: '' },
  ]);
  const [removedSumRow, setRemovedSumRow] = useState<{
    readonly index: number;
    readonly row: SumRowState;
  } | null>(null);

  // Mode 3: interval between two nominal clocks (T02)
  const [intervalStart, setIntervalStart] = useState('');
  const [intervalEnd, setIntervalEnd] = useState('');
  const [intervalPause, setIntervalPause] = useState('0');
  const [intervalNextDay, setIntervalNextDay] = useState(false);

  // Mode 4: bidirectional decimal converter
  const [convertDirection, setConvertDirection] = useState<ConvertDirection>('decimal-to-hm');
  const [convertDecimal, setConvertDecimal] = useState('');
  const [convertHoursInput, setConvertHoursInput] = useState('');
  const [convertMinutesInput, setConvertMinutesInput] = useState('');

  useEffect(() => {
    setMode(parseModeFromUrl());
  }, []);

  function selectMode(nextMode: HoursMode): void {
    setMode(nextMode);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      // Only allowlisted mode param is synced; user inputs never enter the URL.
      url.search = nextMode === 'trabalhadas' ? '' : `?modo=${nextMode}`;
      window.history.replaceState(null, '', url.pathname + url.search);
    }
  }

  const activeMeta = MODES.find((m) => m.id === mode) ?? MODES[0];

  // Live evaluation: Mode 1 (Horas trabalhadas)
  const workEval = useMemo(
    () =>
      calculateWorkPeriod(
        workRows.map((row) => ({
          start: row.start,
          end: row.end,
          pause: row.pause,
          nextDay: row.nextDay,
        })),
      ),
    [workRows],
  );

  // Live evaluation: Mode 2 (Somar e subtrair)
  const sumEval = useMemo(() => {
    const hasEmpty = sumRows.some((r) => r.hours.trim() === '' || r.minutes.trim() === '');
    if (hasEmpty) {
      return { status: 'incomplete' as const, result: null, error: null };
    }
    try {
      const result = sumDurations(
        sumRows.map((r) => ({ operator: r.operator, hours: r.hours, minutes: r.minutes })),
      );
      return { status: 'valid' as const, result, error: null };
    } catch (err) {
      const message = err instanceof DomainError ? err.message : 'Revise as durações informadas.';
      return { status: 'invalid' as const, result: null, error: message };
    }
  }, [sumRows]);

  // Live evaluation: Mode 3 (Entre horários)
  const intervalEval = useMemo(() => {
    if (intervalStart.trim() === '' || intervalEnd.trim() === '') {
      return { status: 'incomplete' as const, result: null, error: null };
    }
    try {
      const pauseVal =
        intervalPause.trim() === '' ? 0 : parseInteger(intervalPause, 0, 1440, 'Intervalo');
      const result = calculateInterval({
        start: intervalStart,
        end: intervalEnd,
        nextDay: intervalNextDay,
        pauseMinutes: pauseVal,
      });
      return { status: 'valid' as const, result, error: null };
    } catch (err) {
      const message =
        err instanceof DomainError ? err.message : 'Revise os horários e o intervalo informados.';
      return { status: 'invalid' as const, result: null, error: message };
    }
  }, [intervalStart, intervalEnd, intervalNextDay, intervalPause]);

  // Live evaluation: Mode 4 (Converter horas)
  const convertEval = useMemo(() => {
    if (convertDirection === 'decimal-to-hm') {
      if (convertDecimal.trim() === '') {
        return { status: 'incomplete' as const, result: null, error: null };
      }
      try {
        const result = convertHours({ direction: 'decimal-to-hm', decimal: convertDecimal });
        return { status: 'valid' as const, result, error: null };
      } catch (err) {
        const message =
          err instanceof DomainError ? err.message : 'Informe um valor decimal válido.';
        return { status: 'invalid' as const, result: null, error: message };
      }
    }
    if (convertHoursInput.trim() === '' || convertMinutesInput.trim() === '') {
      return { status: 'incomplete' as const, result: null, error: null };
    }
    try {
      const result = convertHours({
        direction: 'hm-to-decimal',
        hours: convertHoursInput,
        minutes: convertMinutesInput,
      });
      return { status: 'valid' as const, result, error: null };
    } catch (err) {
      const message = err instanceof DomainError ? err.message : 'Informe horas e minutos válidos.';
      return { status: 'invalid' as const, result: null, error: message };
    }
  }, [convertDirection, convertDecimal, convertHoursInput, convertMinutesInput]);

  // Workdays handlers
  function updateWorkRow(index: number, patch: Partial<Omit<WorkDayState, 'id'>>): void {
    setWorkRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function addWorkRow(): void {
    if (workRows.length >= MAX_WORK_DAYS) {
      return;
    }
    setWorkRows((prev) => [
      ...prev,
      { id: allocId(), start: '', end: '', pause: '01:00', nextDay: false },
    ]);
  }

  function repeatLastWorkRow(): void {
    const last = workRows.at(-1);
    if (!last || workRows.length >= MAX_WORK_DAYS) {
      return;
    }
    setWorkRows((prev) => [...prev, { ...last, id: allocId() }]);
  }

  function removeWorkRow(index: number): void {
    if (workRows.length <= 1) {
      return;
    }
    const target = workRows[index];
    if (!target) {
      return;
    }
    setRemovedWorkRow({ index, row: target });
    setWorkRows((prev) => prev.filter((_, i) => i !== index));
  }

  function undoRemoveWorkRow(): void {
    if (!removedWorkRow || workRows.length >= MAX_WORK_DAYS) {
      return;
    }
    setWorkRows((prev) => {
      const copy = [...prev];
      copy.splice(Math.min(removedWorkRow.index, copy.length), 0, removedWorkRow.row);
      return copy;
    });
    setRemovedWorkRow(null);
  }

  // Sum handlers
  function updateSumRow(index: number, patch: Partial<Omit<SumRowState, 'id'>>): void {
    setSumRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function addSumRow(): void {
    if (sumRows.length >= MAX_SUM_ROWS) {
      return;
    }
    setSumRows((prev) => [...prev, { id: allocId(), operator: '+', hours: '', minutes: '' }]);
  }

  function removeSumRow(index: number): void {
    if (sumRows.length <= 1) {
      return;
    }
    const target = sumRows[index];
    if (!target) {
      return;
    }
    setRemovedSumRow({ index, row: target });
    setSumRows((prev) => prev.filter((_, i) => i !== index));
  }

  function undoRemoveSumRow(): void {
    if (!removedSumRow || sumRows.length >= MAX_SUM_ROWS) {
      return;
    }
    setSumRows((prev) => {
      const copy = [...prev];
      copy.splice(Math.min(removedSumRow.index, copy.length), 0, removedSumRow.row);
      return copy;
    });
    setRemovedSumRow(null);
  }

  function transferEffortToDeadline(minutes: number, sourceLabel: string): void {
    if (minutes <= 0) {
      return;
    }
    saveEffortHandoff({ minutes, sourceLabel });
    window.location.assign('/planejador-de-prazos');
  }

  const canRepeatLastDay =
    workRows.length < MAX_WORK_DAYS && workEval.rows.at(-1)?.status === 'valid';

  // Export snapshots (strictly null when incomplete or invalid)
  const workSnapshot: HoursExportSnapshot | null = workEval.period
    ? {
        toolId: 'horas',
        toolPath: '/calculadora-de-horas',
        title: 'Calculadora de horas trabalhadas',
        modeLabel: 'Horas trabalhadas',
        primaryLabel: workRows.length === 1 ? 'Você trabalhou' : 'Você trabalhou no total',
        primaryValue: workEval.period.netFormatted,
        context: `Descontando ${workEval.period.pauseFormatted} de intervalo em ${workRows.length} ${workRows.length === 1 ? 'dia' : 'dias'}.`,
        premises: [
          'Cálculo aritmético nominal em minutos inteiros.',
          'Não substitui apuração de ponto, jornada legal, CLT ou folha de pagamento.',
        ],
        facts: [
          { label: 'Tempo entre horários', value: workEval.period.grossFormatted },
          { label: 'Total de intervalos', value: workEval.period.pauseFormatted },
          { label: 'Dias', value: String(workRows.length) },
          { label: 'Horas decimais', value: `${workEval.period.decimalHours} h` },
        ],
        tableHeaders: ['Dia', 'Entrada', 'Saída', 'Intervalo', 'Líquido'],
        tableRows: workRows.map((row, idx) => [
          `Dia ${idx + 1}`,
          row.start,
          `${row.end}${row.nextDay ? ' (+1 dia)' : ''}`,
          row.pause.trim() === '' ? '00:00' : row.pause,
          workEval.rows[idx]?.result?.netFormatted ?? '',
        ]),
        ruleVersion: RULE_VERSION,
        generatedAtIso: nowIso(),
      }
    : null;

  const sumSnapshot: HoursExportSnapshot | null = sumEval.result
    ? {
        toolId: 'horas',
        toolPath: '/calculadora-de-horas',
        title: 'Calculadora de horas',
        modeLabel: 'Somar e subtrair',
        primaryLabel: 'Total',
        primaryValue: sumEval.result.formatted,
        context: `${sumEval.result.decimalHours} h decimais em ${sumRows.length} ${sumRows.length === 1 ? 'linha' : 'linhas'}.`,
        premises: [
          'Durações inteiras em horas e minutos; arredondamento decimal apenas na exibição.',
          'Totais negativos e acima de 24 horas são permitidos.',
        ],
        facts: [
          { label: 'Minutos totais', value: `${sumEval.result.totalMinutes} min` },
          { label: 'Horas decimais', value: `${sumEval.result.decimalHours} h` },
        ],
        tableHeaders: ['Linha', 'Operação', 'Horas', 'Minutos'],
        tableRows: sumRows.map((row, idx) => [
          `Linha ${idx + 1}`,
          idx === 0 ? '+' : row.operator,
          row.hours,
          row.minutes,
        ]),
        ruleVersion: RULE_VERSION,
        generatedAtIso: nowIso(),
      }
    : null;

  const intervalSnapshot: HoursExportSnapshot | null = intervalEval.result
    ? {
        toolId: 'horas',
        toolPath: '/calculadora-de-horas',
        title: 'Tempo entre horários',
        modeLabel: 'Entre horários',
        primaryLabel: 'Tempo líquido',
        primaryValue: intervalEval.result.netFormatted,
        context: `Das ${intervalStart} às ${intervalEnd}${intervalNextDay ? ' (dia seguinte)' : ''}, descontando ${intervalEval.result.pauseFormatted} de pausa.`,
        premises: [
          'Horários nominais 24h, sem conversão automática de fuso ou horário de verão.',
          'Não substitui apuração de jornada legal ou ponto eletrônico.',
        ],
        facts: [
          { label: 'Tempo bruto', value: intervalEval.result.grossFormatted },
          { label: 'Intervalo descontado', value: intervalEval.result.pauseFormatted },
          { label: 'Horas decimais', value: `${intervalEval.result.decimalHours} h` },
        ],
        ruleVersion: RULE_VERSION,
        generatedAtIso: nowIso(),
      }
    : null;

  const convertSnapshot: HoursExportSnapshot | null = convertEval.result
    ? {
        toolId: 'horas',
        toolPath: '/calculadora-de-horas',
        title: 'Conversor de horas',
        modeLabel: 'Converter horas',
        primaryLabel: convertDirection === 'decimal-to-hm' ? 'Horas e minutos' : 'Horas decimais',
        primaryValue:
          convertDirection === 'decimal-to-hm'
            ? convertEval.result.formatted
            : `${convertEval.result.decimalHours} h`,
        context:
          convertDirection === 'decimal-to-hm'
            ? `${convertDecimal} h equivalem a ${convertEval.result.formatted} (${convertEval.result.totalMinutes} min).`
            : `${convertHoursInput}h ${convertMinutesInput}min equivalem a ${convertEval.result.decimalHours} h decimais.`,
        premises: [
          'Arredondamento único ao minuto inteiro mais próximo (metade para cima).',
          'Exemplo: 7,30 h corresponde a 7h 18min, não a 7h 30min.',
        ],
        facts: [
          { label: 'Minutos inteiros', value: `${convertEval.result.totalMinutes} min` },
          { label: 'Horas e minutos', value: convertEval.result.formatted },
          { label: 'Horas decimais', value: `${convertEval.result.decimalHours} h` },
        ],
        ruleVersion: RULE_VERSION,
        generatedAtIso: nowIso(),
      }
    : null;

  return (
    <div className="tic-workspace">
      <TicToolSidebar
        activeModule="hours"
        activeMode={mode}
        onSelectMode={(next) => {
          if (ALLOWLISTED_MODES.has(next)) {
            selectMode(next as HoursMode);
          }
        }}
      />

      <div
        className={
          workRows.length > 1 && mode === 'trabalhadas'
            ? 'tic-tool-shell tic-tool-shell--wide'
            : 'tic-tool-shell'
        }
      >
        <div className="tic-tool-head">
          <h1 className="tic-h1">{activeMeta?.title}</h1>
          <p className="tic-tool-head__question">{activeMeta?.question}</p>
          <nav className="tic-mobile-modes" aria-label="Outros cálculos de horas">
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
          {mode === 'trabalhadas' ? (
            <>
              <div className="tic-work-rows">
                {workRows.length > 1 ? (
                  <div className="tic-work-columns" aria-hidden="true">
                    <span>Dia</span>
                    <div className="tic-work-columns__fields">
                      <span>Entrada</span>
                      <span>Saída</span>
                      <span>Intervalo (h:min)</span>
                    </div>
                    <span>Total</span>
                    <span />
                  </div>
                ) : null}

                {workRows.map((row, index) => {
                  const rowEval = workEval.rows[index];
                  const showNextDay =
                    row.nextDay ||
                    (row.start.trim() !== '' && row.end.trim() !== '' && row.end <= row.start);
                  const multi = workRows.length > 1;

                  return (
                    <div
                      key={row.id}
                      className={multi ? 'tic-work-row tic-work-row--multi' : 'tic-work-row'}
                    >
                      {multi ? (
                        <div className="tic-work-row__header">
                          <h2 className="tic-h3">Dia {index + 1}</h2>
                          <span className="tic-work-row__total">
                            {rowEval?.result ? rowEval.result.netFormatted : ''}
                          </span>
                          <Button
                            content="icon"
                            variant="secondary"
                            icon="X"
                            accessibleName={`Remover dia ${index + 1}`}
                            onClick={() => removeWorkRow(index)}
                          />
                        </div>
                      ) : null}

                      <div className="tic-field-triple">
                        <Field
                          id={`work-start-${row.id}`}
                          label={multi ? `Entrada do dia ${index + 1}` : 'Entrada'}
                          type="text"
                          inputMode="numeric"
                          placeholder="08:30"
                          maxLength={5}
                          compact={multi}
                          value={row.start}
                          onChange={(e) => updateWorkRow(index, { start: e.target.value })}
                        />
                        <Field
                          id={`work-end-${row.id}`}
                          label={multi ? `Saída do dia ${index + 1}` : 'Saída'}
                          type="text"
                          inputMode="numeric"
                          placeholder="17:45"
                          maxLength={5}
                          compact={multi}
                          value={row.end}
                          onChange={(e) => updateWorkRow(index, { end: e.target.value })}
                        />
                        <Field
                          id={`work-pause-${row.id}`}
                          label={multi ? `Intervalo do dia ${index + 1}` : 'Intervalo'}
                          unit="h:min"
                          type="text"
                          inputMode="numeric"
                          placeholder="01:00"
                          maxLength={5}
                          compact={multi}
                          value={row.pause}
                          onChange={(e) => updateWorkRow(index, { pause: e.target.value })}
                        />
                      </div>

                      {showNextDay ? (
                        <label className="tic-check">
                          <input
                            type="checkbox"
                            checked={row.nextDay}
                            onChange={(e) => updateWorkRow(index, { nextDay: e.target.checked })}
                          />
                          Terminou no dia seguinte
                        </label>
                      ) : null}

                      {rowEval?.error ? (
                        <p className="tic-field__error" role="alert">
                          {rowEval.error}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              <div className="tic-actions-row">
                <Button
                  content="text"
                  variant="secondary"
                  label="Adicionar outro dia"
                  disabled={workRows.length >= MAX_WORK_DAYS}
                  onClick={addWorkRow}
                />
                <Button
                  content="text"
                  variant="secondary"
                  label="Repetir último dia"
                  disabled={!canRepeatLastDay}
                  onClick={repeatLastWorkRow}
                />
                {removedWorkRow ? (
                  <Button
                    content="text"
                    variant="secondary"
                    label="Desfazer remoção"
                    onClick={undoRemoveWorkRow}
                  />
                ) : null}
              </div>

              {workRows.length >= MAX_WORK_DAYS ? (
                <p className="tic-limit-note" role="status">
                  Limite de {MAX_WORK_DAYS} dias atingido.
                </p>
              ) : null}

              <div aria-live="polite">
                {workEval.period && workSnapshot ? (
                  <>
                    <ResultSummary
                      label={workRows.length === 1 ? 'Você trabalhou' : 'Você trabalhou no total'}
                      value={workEval.period.netFormatted}
                      context={`Descontando ${workEval.period.pauseFormatted} de intervalo.`}
                      facts={[
                        { label: 'Tempo entre horários', value: workEval.period.grossFormatted },
                        { label: 'Dias', value: String(workRows.length) },
                        { label: 'Horas decimais', value: `${workEval.period.decimalHours} h` },
                      ]}
                      actions={
                        <>
                          <ExportPanel snapshot={workSnapshot} handlers={hoursExportHandlers} />
                          {workEval.period.netMinutes > 0 ? (
                            <div className="tic-actions-row">
                              <Button
                                content="text"
                                variant="tertiary"
                                label="Usar este tempo para estimar um prazo"
                                onClick={() =>
                                  transferEffortToDeadline(
                                    workEval.period?.netMinutes ?? 0,
                                    'Horas trabalhadas',
                                  )
                                }
                              />
                            </div>
                          ) : null}
                        </>
                      }
                    />
                    <SaveActivityControl
                      toolId="horas"
                      ruleVersion={RULE_VERSION}
                      defaultTitle={`Horas trabalhadas: ${workEval.period.netFormatted}`}
                      snapshot={{
                        mode: 'trabalhadas',
                        summary: `${workEval.period.netFormatted} em ${workRows.length} dia(s)`,
                        netMinutes: workEval.period.netMinutes,
                        days: workRows.length,
                      }}
                    />
                    <ToolRatingWidget
                      toolId="horas"
                      resultEventId={`horas-trab-${workEval.period.netMinutes}-${workRows.length}`}
                    />
                  </>
                ) : null}
              </div>

              <div className="tic-utility-row" role="group" aria-label="Exemplos e limpeza">
                <Button
                  content="text"
                  variant="tertiary"
                  label="Exemplo de um dia"
                  onClick={() => {
                    setRemovedWorkRow(null);
                    setWorkRows([
                      {
                        id: allocId(),
                        start: '08:30',
                        end: '17:45',
                        pause: '01:00',
                        nextDay: false,
                      },
                    ]);
                  }}
                />
                <Button
                  content="text"
                  variant="tertiary"
                  label="Exemplo de semana"
                  onClick={() => {
                    setRemovedWorkRow(null);
                    setWorkRows([
                      {
                        id: allocId(),
                        start: '08:00',
                        end: '17:00',
                        pause: '01:00',
                        nextDay: false,
                      },
                      {
                        id: allocId(),
                        start: '08:00',
                        end: '18:00',
                        pause: '01:00',
                        nextDay: false,
                      },
                      {
                        id: allocId(),
                        start: '09:00',
                        end: '17:00',
                        pause: '01:00',
                        nextDay: false,
                      },
                      {
                        id: allocId(),
                        start: '08:00',
                        end: '17:00',
                        pause: '01:00',
                        nextDay: false,
                      },
                      {
                        id: allocId(),
                        start: '08:00',
                        end: '16:00',
                        pause: '01:00',
                        nextDay: false,
                      },
                    ]);
                  }}
                />
                <Button
                  content="text"
                  variant="tertiary"
                  label="Limpar campos"
                  onClick={() => {
                    setRemovedWorkRow(null);
                    setWorkRows([
                      { id: allocId(), start: '', end: '', pause: '01:00', nextDay: false },
                    ]);
                  }}
                />
              </div>
            </>
          ) : null}

          {mode === 'somar' ? (
            <>
              <div className="tic-form-grid">
                {sumRows.map((row, index) => (
                  <div
                    key={row.id}
                    className={index === 0 ? 'tic-sum-row tic-sum-row--first' : 'tic-sum-row'}
                  >
                    {index > 0 ? (
                      <div className="tic-field">
                        <label className="tic-field__label" htmlFor={`sum-op-${row.id}`}>
                          Operação {index + 1}
                        </label>
                        <select
                          id={`sum-op-${row.id}`}
                          className="tic-select"
                          value={row.operator}
                          onChange={(e) =>
                            updateSumRow(index, {
                              operator: e.target.value === '-' ? '-' : '+',
                            })
                          }
                        >
                          <option value="+">Somar (+)</option>
                          <option value="-">Subtrair (−)</option>
                        </select>
                      </div>
                    ) : null}
                    <Field
                      id={`sum-h-${row.id}`}
                      label={index === 0 ? 'Horas' : `Horas ${index + 1}`}
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      value={row.hours}
                      onChange={(e) => updateSumRow(index, { hours: e.target.value })}
                    />
                    <Field
                      id={`sum-m-${row.id}`}
                      label={index === 0 ? 'Minutos' : `Minutos ${index + 1}`}
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      value={row.minutes}
                      onChange={(e) => updateSumRow(index, { minutes: e.target.value })}
                    />
                    <Button
                      content="icon"
                      variant="secondary"
                      icon="X"
                      disabled={sumRows.length <= 1}
                      accessibleName={`Remover linha ${index + 1}`}
                      onClick={() => removeSumRow(index)}
                    />
                  </div>
                ))}
              </div>

              {sumEval.error ? (
                <p
                  className="tic-field__error"
                  role="alert"
                  style={{ marginTop: 'var(--space-4)' }}
                >
                  {sumEval.error}
                </p>
              ) : null}

              <div className="tic-actions-row">
                <Button
                  content="text"
                  variant="secondary"
                  label="Adicionar duração"
                  disabled={sumRows.length >= MAX_SUM_ROWS}
                  onClick={addSumRow}
                />
                {removedSumRow ? (
                  <Button
                    content="text"
                    variant="secondary"
                    label="Desfazer remoção"
                    onClick={undoRemoveSumRow}
                  />
                ) : null}
              </div>

              <div aria-live="polite">
                {sumEval.result && sumSnapshot ? (
                  <>
                    <ResultSummary
                      label="Total"
                      value={sumEval.result.formatted}
                      context={`${sumEval.result.decimalHours} h decimais.`}
                      facts={[
                        { label: 'Total em minutos', value: `${sumEval.result.totalMinutes} min` },
                        { label: 'Linhas consideradas', value: String(sumRows.length) },
                      ]}
                      actions={
                        <>
                          <ExportPanel snapshot={sumSnapshot} handlers={hoursExportHandlers} />
                          {sumEval.result.positiveForTransfer ? (
                            <div className="tic-actions-row">
                              <Button
                                content="text"
                                variant="tertiary"
                                label="Usar este tempo para estimar um prazo"
                                onClick={() =>
                                  transferEffortToDeadline(
                                    sumEval.result?.positiveForTransfer ?? 0,
                                    'Somar e subtrair',
                                  )
                                }
                              />
                            </div>
                          ) : null}
                        </>
                      }
                    />
                    <SaveActivityControl
                      toolId="horas"
                      ruleVersion={RULE_VERSION}
                      defaultTitle={`Soma de horas: ${sumEval.result.formatted}`}
                      snapshot={{
                        mode: 'somar',
                        summary: `${sumEval.result.formatted} (${sumEval.result.decimalHours} h)`,
                        totalMinutes: sumEval.result.totalMinutes,
                      }}
                    />
                    <ToolRatingWidget
                      toolId="horas"
                      resultEventId={`horas-soma-${sumEval.result.totalMinutes}-${sumRows.length}`}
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
                    setRemovedSumRow(null);
                    setSumRows([
                      { id: allocId(), operator: '+', hours: '12', minutes: '45' },
                      { id: allocId(), operator: '+', hours: '15', minutes: '45' },
                      { id: allocId(), operator: '-', hours: '1', minutes: '20' },
                    ]);
                  }}
                />
                <Button
                  content="text"
                  variant="tertiary"
                  label="Limpar campos"
                  onClick={() => {
                    setRemovedSumRow(null);
                    setSumRows([
                      { id: allocId(), operator: '+', hours: '', minutes: '' },
                      { id: allocId(), operator: '+', hours: '', minutes: '' },
                    ]);
                  }}
                />
              </div>
            </>
          ) : null}

          {mode === 'intervalo' ? (
            <>
              <div className="tic-form-grid">
                <div className="tic-field-pair">
                  <Field
                    id="interval-start"
                    label="Hora inicial"
                    unit="HH:MM"
                    type="text"
                    inputMode="numeric"
                    placeholder="22:00"
                    maxLength={5}
                    value={intervalStart}
                    onChange={(e) => setIntervalStart(e.target.value)}
                  />
                  <Field
                    id="interval-end"
                    label="Hora final"
                    unit="HH:MM"
                    type="text"
                    inputMode="numeric"
                    placeholder="06:00"
                    maxLength={5}
                    value={intervalEnd}
                    onChange={(e) => setIntervalEnd(e.target.value)}
                  />
                </div>
                <Field
                  id="interval-pause"
                  label="Intervalo"
                  unit="min"
                  type="text"
                  inputMode="numeric"
                  placeholder="60"
                  value={intervalPause}
                  onChange={(e) => setIntervalPause(e.target.value)}
                />
                <label className="tic-check">
                  <input
                    type="checkbox"
                    checked={intervalNextDay}
                    onChange={(e) => setIntervalNextDay(e.target.checked)}
                  />
                  Terminou no dia seguinte
                </label>
              </div>

              {intervalEval.error ? (
                <p
                  className="tic-field__error"
                  role="alert"
                  style={{ marginTop: 'var(--space-3)' }}
                >
                  {intervalEval.error}
                </p>
              ) : null}

              <div aria-live="polite">
                {intervalEval.result && intervalSnapshot ? (
                  <>
                    <ResultSummary
                      label="Tempo entre horários, descontadas as pausas"
                      value={intervalEval.result.netFormatted}
                      context={`Tempo bruto de ${intervalEval.result.grossFormatted}, com ${intervalEval.result.pauseFormatted} de pausa.`}
                      facts={[
                        { label: 'Tempo bruto', value: intervalEval.result.grossFormatted },
                        {
                          label: 'Intervalo descontado',
                          value: intervalEval.result.pauseFormatted,
                        },
                        { label: 'Horas decimais', value: `${intervalEval.result.decimalHours} h` },
                      ]}
                      actions={
                        <>
                          <ExportPanel snapshot={intervalSnapshot} handlers={hoursExportHandlers} />
                          {intervalEval.result.netMinutes > 0 ? (
                            <div className="tic-actions-row">
                              <Button
                                content="text"
                                variant="tertiary"
                                label="Usar este tempo para estimar um prazo"
                                onClick={() =>
                                  transferEffortToDeadline(
                                    intervalEval.result?.netMinutes ?? 0,
                                    'Entre horários',
                                  )
                                }
                              />
                            </div>
                          ) : null}
                        </>
                      }
                    />
                    <SaveActivityControl
                      toolId="horas"
                      ruleVersion={RULE_VERSION}
                      defaultTitle={`Intervalo: ${intervalEval.result.netFormatted}`}
                      snapshot={{
                        mode: 'intervalo',
                        summary: `${intervalEval.result.netFormatted} (${intervalStart} a ${intervalEnd})`,
                        netMinutes: intervalEval.result.netMinutes,
                      }}
                    />
                    <ToolRatingWidget
                      toolId="horas"
                      resultEventId={`horas-int-${intervalEval.result.netMinutes}-${intervalEval.result.pauseMinutes}`}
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
                    setIntervalStart('22:00');
                    setIntervalEnd('06:00');
                    setIntervalPause('60');
                    setIntervalNextDay(true);
                  }}
                />
                <Button
                  content="text"
                  variant="tertiary"
                  label="Limpar campos"
                  onClick={() => {
                    setIntervalStart('');
                    setIntervalEnd('');
                    setIntervalPause('0');
                    setIntervalNextDay(false);
                  }}
                />
              </div>
            </>
          ) : null}

          {mode === 'converter' ? (
            <>
              <div className="tic-segmented" role="group" aria-label="Sentido da conversão">
                <button
                  type="button"
                  className="tic-segmented__item"
                  aria-pressed={convertDirection === 'decimal-to-hm'}
                  onClick={() => setConvertDirection('decimal-to-hm')}
                >
                  Decimal para horas e minutos
                </button>
                <button
                  type="button"
                  className="tic-segmented__item"
                  aria-pressed={convertDirection === 'hm-to-decimal'}
                  onClick={() => setConvertDirection('hm-to-decimal')}
                >
                  Horas e minutos para decimal
                </button>
              </div>

              {convertDirection === 'decimal-to-hm' ? (
                <Field
                  id="convert-decimal"
                  label="Horas decimais"
                  unit="h"
                  hint="Aceita vírgula ou ponto, até 4 casas. Exemplo: 7,30 h equivale a 7h 18min."
                  type="text"
                  inputMode="decimal"
                  placeholder="7,30"
                  value={convertDecimal}
                  onChange={(e) => setConvertDecimal(e.target.value)}
                />
              ) : (
                <div className="tic-field-pair">
                  <Field
                    id="convert-hours"
                    label="Horas"
                    type="text"
                    inputMode="numeric"
                    placeholder="7"
                    value={convertHoursInput}
                    onChange={(e) => setConvertHoursInput(e.target.value)}
                  />
                  <Field
                    id="convert-minutes"
                    label="Minutos"
                    type="text"
                    inputMode="numeric"
                    placeholder="18"
                    value={convertMinutesInput}
                    onChange={(e) => setConvertMinutesInput(e.target.value)}
                  />
                </div>
              )}

              {convertEval.error ? (
                <p
                  className="tic-field__error"
                  role="alert"
                  style={{ marginTop: 'var(--space-3)' }}
                >
                  {convertEval.error}
                </p>
              ) : null}

              <div aria-live="polite">
                {convertEval.result && convertSnapshot ? (
                  <>
                    <ResultSummary
                      label={
                        convertDirection === 'decimal-to-hm' ? 'Horas e minutos' : 'Horas decimais'
                      }
                      value={
                        convertDirection === 'decimal-to-hm'
                          ? convertEval.result.formatted
                          : `${convertEval.result.decimalHours} h`
                      }
                      context={
                        convertDirection === 'decimal-to-hm'
                          ? `${convertEval.result.decimalHours} h decimais.`
                          : convertEval.result.formatted
                      }
                      facts={[
                        {
                          label: 'Minutos inteiros',
                          value: `${convertEval.result.totalMinutes} min`,
                        },
                        { label: 'Horas e minutos', value: convertEval.result.formatted },
                        { label: 'Horas decimais', value: `${convertEval.result.decimalHours} h` },
                      ]}
                      actions={
                        <>
                          <ExportPanel snapshot={convertSnapshot} handlers={hoursExportHandlers} />
                          {convertEval.result.totalMinutes > 0 ? (
                            <div className="tic-actions-row">
                              <Button
                                content="text"
                                variant="tertiary"
                                label="Usar este tempo para estimar um prazo"
                                onClick={() =>
                                  transferEffortToDeadline(
                                    convertEval.result?.totalMinutes ?? 0,
                                    'Converter horas',
                                  )
                                }
                              />
                            </div>
                          ) : null}
                        </>
                      }
                    />
                    <SaveActivityControl
                      toolId="horas"
                      ruleVersion={RULE_VERSION}
                      defaultTitle={`Conversão: ${convertEval.result.formatted}`}
                      snapshot={{
                        mode: 'converter',
                        summary: `${convertEval.result.formatted} = ${convertEval.result.decimalHours} h`,
                        totalMinutes: convertEval.result.totalMinutes,
                      }}
                    />
                    <ToolRatingWidget
                      toolId="horas"
                      resultEventId={`horas-conv-${convertEval.result.totalMinutes}`}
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
                    if (convertDirection === 'decimal-to-hm') {
                      setConvertDecimal('7,30');
                    } else {
                      setConvertHoursInput('7');
                      setConvertMinutesInput('18');
                    }
                  }}
                />
                <Button
                  content="text"
                  variant="tertiary"
                  label="Limpar campos"
                  onClick={() => {
                    setConvertDecimal('');
                    setConvertHoursInput('');
                    setConvertMinutesInput('');
                  }}
                />
              </div>
            </>
          ) : null}

          <LocalDraftControl<HoursDraft>
            toolId="horas"
            getSnapshot={() => ({
              mode,
              workRows,
              sumRows,
              intervalStart,
              intervalEnd,
              intervalPause,
              intervalNextDay,
              convertDirection,
              convertDecimal,
              convertHoursInput,
              convertMinutesInput,
            })}
            onRestore={(draft) => {
              if (draft.mode) {
                selectMode(draft.mode);
              }
              if (Array.isArray(draft.workRows) && draft.workRows.length > 0) {
                setWorkRows(draft.workRows);
              }
              if (Array.isArray(draft.sumRows) && draft.sumRows.length > 0) {
                setSumRows(draft.sumRows);
              }
              setIntervalStart(draft.intervalStart ?? '');
              setIntervalEnd(draft.intervalEnd ?? '');
              setIntervalPause(draft.intervalPause ?? '0');
              setIntervalNextDay(Boolean(draft.intervalNextDay));
              if (
                draft.convertDirection === 'decimal-to-hm' ||
                draft.convertDirection === 'hm-to-decimal'
              ) {
                setConvertDirection(draft.convertDirection);
              }
              setConvertDecimal(draft.convertDecimal ?? '');
              setConvertHoursInput(draft.convertHoursInput ?? '');
              setConvertMinutesInput(draft.convertMinutesInput ?? '');
            }}
          />

          <p className="tic-premise">
            Cálculos nominais em minutos inteiros, feitos neste navegador e sem cadastro.
          </p>
        </section>
      </div>
    </div>
  );
}
