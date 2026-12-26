import { useEffect, useMemo, useState } from 'react';
import {
  DomainError,
  RULE_VERSION,
  WEEKDAY_SHORT_LABELS,
  calculateDeadline,
  createDefaultCalendar,
  formatCivilDatePtBr,
  formatMinutes,
  formatMinutesAsDecimal,
  parseDecimalHoursToMinutes,
  parseInteger,
  summarizeCalendarPremise,
  type CivilCalendarConfig,
  type DayOverride,
  type ToolExportSnapshot,
  type WeeklyMinutesProfile,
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
import {
  clearCalendarHandoff,
  clearEffortHandoff,
  readCalendarHandoff,
  readEffortHandoff,
  type CalendarHandoff,
  type EffortHandoff,
} from '../lib/handoff.ts';
import { LocalDraftControl } from './LocalDraftControl.tsx';
import { SaveActivityControl } from './SaveActivityControl.tsx';
import { TicToolSidebar } from './TicToolSidebar.tsx';
import { ToolRatingWidget } from './ToolRatingWidget.tsx';

interface DeadlineDraft {
  readonly effort: string;
  readonly startDate: string;
  readonly daily: string;
  readonly limitDate: string;
  readonly margin: string;
  readonly calendar: CivilCalendarConfig;
}

function nowIso(): string {
  return new Date().toISOString();
}

function formatHourShort(minutes: number): string {
  return `${formatMinutesAsDecimal(minutes)} h`;
}

export function DeadlineCalculatorApp() {
  const [effort, setEffort] = useState('');
  const [startDate, setStartDate] = useState('');
  const [daily, setDaily] = useState('');
  const [limitDate, setLimitDate] = useState('');
  const [margin, setMargin] = useState('0');
  const [calendar, setCalendar] = useState<CivilCalendarConfig>(() => createDefaultCalendar());

  // Optional variable hours per weekday (null = uniform daily capacity)
  const [weeklyDraft, setWeeklyDraft] = useState<readonly string[] | null>(null);

  // Per-date overrides with single-step undo snapshot
  const [overrides, setOverrides] = useState<Readonly<Record<string, DayOverride>>>({});
  const [previousOverrides, setPreviousOverrides] = useState<Readonly<
    Record<string, DayOverride>
  > | null>(null);
  const [overrideDate, setOverrideDate] = useState('');
  const [overrideHours, setOverrideHours] = useState('');
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideError, setOverrideError] = useState<string | null>(null);

  // Explicit opt-in handoff banners from Horas and Dias
  const [handoff, setHandoff] = useState<EffortHandoff | null>(null);
  const [calendarHandoff, setCalendarHandoff] = useState<CalendarHandoff | null>(null);

  useEffect(() => {
    const incoming = readEffortHandoff();
    if (incoming) {
      setHandoff(incoming);
    }
    const incomingCal = readCalendarHandoff();
    if (incomingCal) {
      setCalendarHandoff(incomingCal);
    }
  }, []);

  function applyCalendarHandoff(): void {
    if (!calendarHandoff) {
      return;
    }
    setCalendar(calendarHandoff.calendar);
    if (calendarHandoff.startDate) {
      setStartDate(calendarHandoff.startDate);
    }
    clearCalendarHandoff();
    setCalendarHandoff(null);
  }

  function dismissCalendarHandoff(): void {
    clearCalendarHandoff();
    setCalendarHandoff(null);
  }

  const premiseSummary = useMemo(() => summarizeCalendarPremise(calendar), [calendar]);

  function applyHandoff(): void {
    if (!handoff) {
      return;
    }
    setEffort(formatMinutesAsDecimal(handoff.minutes));
    clearEffortHandoff();
    setHandoff(null);
  }

  function dismissHandoff(): void {
    clearEffortHandoff();
    setHandoff(null);
  }

  function updateWeeklyDay(index: number, value: string): void {
    const base = weeklyDraft ? [...weeklyDraft] : Array.from({ length: 7 }, () => daily || '0');
    base[index] = value;
    setWeeklyDraft(base);
  }

  function applyOverride(): void {
    const dateTrimmed = overrideDate.trim();
    if (dateTrimmed === '') {
      setOverrideError('Escolha o dia que deseja ajustar.');
      return;
    }
    if (overrideHours.trim() === '') {
      setOverrideError('Informe as horas disponíveis nesse dia.');
      return;
    }

    try {
      const minutes = parseDecimalHoursToMinutes(overrideHours, 24);
      const nextOverrides: Record<string, DayOverride> = {
        ...overrides,
        [dateTrimmed]: { minutes, open: overrideOpen },
      };

      // Validate closed-day confirmation right away if startDate is already filled
      if (startDate.trim() !== '' && effort.trim() !== '' && daily.trim() !== '') {
        calculateDeadline({
          effortMinutes: parseDecimalHoursToMinutes(effort),
          start: startDate,
          dailyMinutes: parseDecimalHoursToMinutes(daily, 24),
          limit: limitDate,
          marginPercent: margin.trim() === '' ? 0 : parseInteger(margin, 0, 100, 'Margem'),
          calendar,
          overrides: nextOverrides,
        });
      }

      setPreviousOverrides(overrides);
      setOverrides(nextOverrides);
      setOverrideDate('');
      setOverrideHours('');
      setOverrideOpen(false);
      setOverrideError(null);
    } catch (err) {
      setOverrideError(err instanceof DomainError ? err.message : 'Revise a data e as horas.');
    }
  }

  function removeOverride(iso: string): void {
    const next = Object.fromEntries(Object.entries(overrides).filter(([key]) => key !== iso));
    setPreviousOverrides(overrides);
    setOverrides(next);
  }

  function undoOverride(): void {
    if (!previousOverrides) {
      return;
    }
    setOverrides(previousOverrides);
    setPreviousOverrides(null);
  }

  // Live evaluation (T05/T06)
  const evaluation = useMemo(() => {
    if (effort.trim() === '' || startDate.trim() === '' || daily.trim() === '') {
      return { status: 'incomplete' as const, result: null, error: null };
    }

    try {
      const effortMinutes = parseDecimalHoursToMinutes(effort);
      const dailyMinutes = parseDecimalHoursToMinutes(daily, 24);
      const marginPercent = margin.trim() === '' ? 0 : parseInteger(margin, 0, 100, 'Margem');

      let weeklyMinutes: WeeklyMinutesProfile | null = null;
      if (weeklyDraft) {
        const parsedWeek = weeklyDraft.map((item) =>
          item.trim() === '' ? 0 : parseDecimalHoursToMinutes(item, 24),
        );
        weeklyMinutes = [
          parsedWeek[0] ?? 0,
          parsedWeek[1] ?? 0,
          parsedWeek[2] ?? 0,
          parsedWeek[3] ?? 0,
          parsedWeek[4] ?? 0,
          parsedWeek[5] ?? 0,
          parsedWeek[6] ?? 0,
        ];
      }

      const result = calculateDeadline({
        effortMinutes,
        start: startDate,
        dailyMinutes,
        limit: limitDate,
        marginPercent,
        calendar,
        overrides,
        weeklyMinutes,
      });

      return { status: 'valid' as const, result, error: null };
    } catch (err) {
      const message =
        err instanceof DomainError ? err.message : 'Revise os valores informados no planejamento.';
      return { status: 'invalid' as const, result: null, error: message };
    }
  }, [effort, startDate, daily, limitDate, margin, calendar, overrides, weeklyDraft]);

  const result = evaluation.result;
  const hasLimit = limitDate.trim() !== '';
  const isIncompleteLimit = Boolean(hasLimit && result && !result.limitCovered);

  const exportSnapshot: ToolExportSnapshot | null =
    result && result.plannedMinutes > 0 && !isIncompleteLimit
      ? {
          title: 'Planejador de prazos de entrega',
          modeLabel: 'Planejar prazo',
          primaryLabel: result.completion ? 'Previsão de entrega' : 'Até onde é possível planejar',
          primaryValue:
            result.completionLongPtBr ??
            (result.remainingMinutes > 0
              ? `${formatMinutes(result.remainingMinutes)} restantes`
              : 'Sem previsão'),
          context:
            result.capacityToLimit === null
              ? `${formatMinutes(result.plannedMinutes)} de trabalho planejado.`
              : (result.deficitMinutes ?? 0) > 0
                ? `${formatMinutes(result.deficitMinutes ?? 0)} de déficit até a data limite (${formatMinutes(result.capacityToLimit)} disponíveis).`
                : (result.slackMinutes ?? 0) > 0
                  ? `${formatMinutes(result.slackMinutes ?? 0)} de folga até a data limite (${formatMinutes(result.capacityToLimit)} disponíveis).`
                  : `Horas suficientes até a data limite (${formatMinutes(result.capacityToLimit)} disponíveis).`,
          premises: [
            premiseSummary,
            'Estimativa baseada na disponibilidade informada. Não garante SLA nem prazo legal.',
          ],
          facts: [
            { label: 'Trabalho planejado', value: formatMinutes(result.plannedMinutes) },
            { label: 'Início', value: formatCivilDatePtBr(startDate) },
            ...(hasLimit
              ? [
                  { label: 'Data combinada', value: formatCivilDatePtBr(limitDate) },
                  {
                    label: 'Disponível até a data combinada',
                    value:
                      result.capacityToLimit === null
                        ? 'Não apurado'
                        : formatMinutes(result.capacityToLimit),
                  },
                ]
              : []),
          ],
          tableHeaders: ['Data', 'Disponível', 'Planejado', 'Restam', 'Observação'],
          tableRows: result.rows
            .slice(0, 100)
            .map((row) => [
              row.datePtBr,
              formatMinutes(row.capacityMinutes),
              formatMinutes(row.allocatedMinutes),
              formatMinutes(row.remainingMinutes),
              row.reason,
            ]),
          toolId: 'prazos',
          toolPath: '/planejador-de-prazos',
          ruleVersion: RULE_VERSION,
          generatedAtIso: nowIso(),
        }
      : null;

  const summaryContext = result
    ? result.capacityToLimit === null
      ? `${result.unavailableReason ? `${result.unavailableReason} ` : ''}${formatMinutes(result.plannedMinutes)} de trabalho planejado.`
      : (result.deficitMinutes ?? 0) > 0
        ? `${(result.deficitMinutes ?? 0) === 60 ? 'Falta' : 'Faltam'} ${formatMinutes(result.deficitMinutes ?? 0)} até a data limite. ${formatMinutes(result.capacityToLimit)} disponíveis.`
        : (result.slackMinutes ?? 0) > 0
          ? `${(result.slackMinutes ?? 0) === 60 ? 'Sobra' : 'Sobram'} ${formatMinutes(result.slackMinutes ?? 0)} até a data limite. ${formatMinutes(result.capacityToLimit)} disponíveis.`
          : `Horas suficientes até a data limite. ${formatMinutes(result.capacityToLimit)} disponíveis.`
    : '';

  const overrideEntries = Object.entries(overrides).sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="tic-workspace">
      <TicToolSidebar activeModule="deadline" activeMode="deadline" />

      <div className="tic-tool-shell">
        <div className="tic-tool-head">
          <h1 className="tic-h1">Calculadora de prazos de entrega</h1>
          <p className="tic-tool-head__question">Quando você consegue terminar seu trabalho?</p>
        </div>

        {handoff ? (
          <section className="tic-handoff-banner" aria-label="Transferência recebida">
            <p className="tic-handoff-banner__text">
              Tempo trazido de <strong>{handoff.sourceLabel}</strong>:{' '}
              <strong>{formatMinutes(handoff.minutes)}</strong> ({formatHourShort(handoff.minutes)}
              ). Deseja preencher as horas necessárias?
            </p>
            <div className="tic-handoff-banner__actions">
              <Button
                content="text"
                variant="primary"
                label="Usar esse tempo"
                onClick={applyHandoff}
              />
              <Button
                content="text"
                variant="secondary"
                label="Descartar"
                onClick={dismissHandoff}
              />
            </div>
          </section>
        ) : null}

        {calendarHandoff ? (
          <section className="tic-handoff-banner" aria-label="Calendário recebido de Dias">
            <p className="tic-handoff-banner__text">
              Calendário trazido de <strong>{calendarHandoff.sourceLabel}</strong>
              {calendarHandoff.startDate
                ? ` (início sugerido: ${formatCivilDatePtBr(calendarHandoff.startDate)})`
                : ''}
              . Deseja aplicar estas regras de dias úteis?
            </p>
            <div className="tic-handoff-banner__actions">
              <Button
                content="text"
                variant="primary"
                label="Aplicar calendário vindo de Dias"
                onClick={applyCalendarHandoff}
              />
              <Button
                content="text"
                variant="secondary"
                label="Descartar"
                onClick={dismissCalendarHandoff}
              />
            </div>
          </section>
        ) : null}

        <section className="tic-form-surface" aria-label="Planejador de prazos">
          <div className="tic-form-grid">
            <Field
              id="deadline-effort"
              label="Quantas horas você precisa?"
              unit="h"
              type="text"
              inputMode="decimal"
              placeholder="15"
              value={effort}
              onChange={(e) => setEffort(e.target.value)}
            />
            <div className="tic-field-pair">
              <Field
                id="deadline-start"
                label="Quando você pode começar?"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <Field
                id="deadline-daily"
                label="Quantas horas disponíveis por dia?"
                unit="h"
                type="text"
                inputMode="decimal"
                placeholder="4"
                value={daily}
                onChange={(e) => setDaily(e.target.value)}
              />
            </div>
          </div>

          <p className="tic-premise">{premiseSummary}</p>

          <Disclosure summary="Calendário, prazo e disponibilidade" defaultOpen={hasLimit}>
            <div className="tic-form-grid">
              <div className="tic-field-pair">
                <Field
                  id="deadline-limit"
                  label="Data de entrega combinada (opcional)"
                  type="date"
                  value={limitDate}
                  onChange={(e) => setLimitDate(e.target.value)}
                />
                <Field
                  id="deadline-margin"
                  label="Margem para imprevistos"
                  unit="%"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={margin}
                  onChange={(e) => setMargin(e.target.value)}
                />
              </div>

              <CalendarOptions idPrefix="deadline" value={calendar} onChange={setCalendar} />

              <Disclosure summary="Horas diferentes por dia">
                <div className="tic-weekly-grid">
                  {WEEKDAY_SHORT_LABELS.map((dayLabel, idx) => (
                    <Field
                      key={dayLabel}
                      id={`deadline-week-${idx}`}
                      label={dayLabel}
                      type="text"
                      inputMode="decimal"
                      compact
                      value={weeklyDraft ? (weeklyDraft[idx] ?? '') : daily}
                      onChange={(e) => updateWeeklyDay(idx, e.target.value)}
                    />
                  ))}
                </div>
                {weeklyDraft ? (
                  <div className="tic-actions-row">
                    <Button
                      content="text"
                      variant="tertiary"
                      label="Usar mesmas horas todos os dias"
                      onClick={() => setWeeklyDraft(null)}
                    />
                  </div>
                ) : null}
              </Disclosure>

              <Disclosure summary="Ajustar um dia">
                <div className="tic-form-grid">
                  <div className="tic-field-pair">
                    <Field
                      id="override-date"
                      label="Dia a ajustar"
                      type="date"
                      value={overrideDate}
                      onChange={(e) => {
                        setOverrideDate(e.target.value);
                        if (overrideError) {
                          setOverrideError(null);
                        }
                      }}
                    />
                    <Field
                      id="override-hours"
                      label="Horas disponíveis nesse dia"
                      unit="h"
                      type="text"
                      inputMode="decimal"
                      placeholder="2"
                      value={overrideHours}
                      onChange={(e) => {
                        setOverrideHours(e.target.value);
                        if (overrideError) {
                          setOverrideError(null);
                        }
                      }}
                    />
                  </div>
                  <label className="tic-check">
                    <input
                      type="checkbox"
                      checked={overrideOpen}
                      onChange={(e) => setOverrideOpen(e.target.checked)}
                    />
                    Disponível mesmo se o dia estiver fechado
                  </label>
                  <div>
                    <Button
                      content="text"
                      variant="secondary"
                      label="Aplicar ajuste"
                      onClick={applyOverride}
                    />
                  </div>
                  {overrideError ? (
                    <p className="tic-field__error" role="alert">
                      {overrideError}
                    </p>
                  ) : null}
                </div>

                {overrideEntries.length > 0 ? (
                  <ul className="tic-override-list" aria-label="Ajustes por dia">
                    {overrideEntries.map(([iso, item]) => {
                      const label = formatCivilDatePtBr(iso);
                      return (
                        <li className="tic-override-list__item" key={iso}>
                          <span>
                            {label} · {formatMinutes(item.minutes)}
                          </span>
                          <Button
                            content="icon"
                            variant="secondary"
                            icon="X"
                            accessibleName={`Remover ajuste de ${label}`}
                            onClick={() => removeOverride(iso)}
                          />
                        </li>
                      );
                    })}
                  </ul>
                ) : null}

                {previousOverrides ? (
                  <div className="tic-actions-row">
                    <Button
                      content="text"
                      variant="tertiary"
                      label="Desfazer ajuste"
                      onClick={undoOverride}
                    />
                  </div>
                ) : null}
              </Disclosure>
            </div>
          </Disclosure>

          {evaluation.error ? (
            <p className="tic-field__error" role="alert" style={{ marginTop: 'var(--space-4)' }}>
              {evaluation.error}
            </p>
          ) : null}

          <div aria-live="polite">
            {result && result.plannedMinutes === 0 ? (
              <ResultSummary
                label="Tempo necessário"
                value="0h"
                context="Nenhum trabalho a distribuir."
              />
            ) : null}

            {result && result.plannedMinutes > 0 ? (
              <>
                <ResultSummary
                  label={result.completion ? 'Previsão de entrega' : 'Até onde é possível planejar'}
                  value={
                    result.completionLongPtBr ??
                    (result.remainingMinutes > 0
                      ? `${formatMinutes(result.remainingMinutes)} restantes`
                      : 'Sem previsão')
                  }
                  context={summaryContext}
                  facts={[
                    { label: 'Esforço planejado', value: formatMinutes(result.plannedMinutes) },
                    ...(result.capacityToLimit !== null
                      ? [
                          {
                            label: 'Disponível até a data limite',
                            value: formatMinutes(result.capacityToLimit),
                          },
                          ...(result.slackMinutes && result.slackMinutes > 0
                            ? [{ label: 'Folga', value: formatMinutes(result.slackMinutes) }]
                            : []),
                          ...(result.deficitMinutes && result.deficitMinutes > 0
                            ? [{ label: 'Déficit', value: formatMinutes(result.deficitMinutes) }]
                            : []),
                        ]
                      : []),
                  ]}
                  details={
                    result.rows.length > 0 ? (
                      <div className="tic-detail-table-wrap">
                        <table className="tic-detail-table">
                          <thead>
                            <tr>
                              <th>Data</th>
                              <th>Disponível</th>
                              <th>Planejado</th>
                              <th>Restam</th>
                            </tr>
                          </thead>
                          <tbody>
                            {result.rows.slice(0, result.completion ? 100 : 60).map((row) => (
                              <tr key={row.date}>
                                <td>{row.datePtBr}</td>
                                <td>{formatMinutes(row.capacityMinutes)}</td>
                                <td>{formatMinutes(row.allocatedMinutes)}</td>
                                <td>{formatMinutes(row.remainingMinutes)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {result.rows.length > (result.completion ? 100 : 60) ? (
                          <p className="tic-premise">
                            Primeiras {result.completion ? 100 : 60} datas.
                          </p>
                        ) : null}
                      </div>
                    ) : undefined
                  }
                  actions={
                    exportSnapshot ? (
                      <ExportPanel snapshot={exportSnapshot} handlers={hoursExportHandlers} />
                    ) : undefined
                  }
                />
                <SaveActivityControl
                  toolId="prazos"
                  ruleVersion={RULE_VERSION}
                  defaultTitle={`Prazo: ${result.completionLongPtBr ?? formatMinutes(result.plannedMinutes)}`}
                  snapshot={{
                    summary: `${formatMinutes(result.plannedMinutes)} · ${result.completionLongPtBr ?? 'Sem previsão'}`,
                    plannedMinutes: result.plannedMinutes,
                  }}
                />
                <ToolRatingWidget
                  toolId="prazos"
                  resultEventId={`prazos-${result.plannedMinutes}-${result.rows.length}`}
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
                setEffort('15');
                setStartDate('2026-12-22');
                setDaily('4');
                setLimitDate('2026-12-28');
                setMargin('0');
                setCalendar(createDefaultCalendar());
                setWeeklyDraft(null);
                setOverrides({});
                setPreviousOverrides(null);
                setOverrideError(null);
              }}
            />
            <Button
              content="text"
              variant="tertiary"
              label="Limpar campos"
              onClick={() => {
                setEffort('');
                setStartDate('');
                setDaily('');
                setLimitDate('');
                setMargin('0');
                setWeeklyDraft(null);
                setOverrides({});
                setPreviousOverrides(null);
                setOverrideError(null);
              }}
            />
          </div>

          <LocalDraftControl<DeadlineDraft>
            toolId="prazos"
            getSnapshot={() => ({
              effort,
              startDate,
              daily,
              limitDate,
              margin,
              calendar,
            })}
            onRestore={(draft) => {
              setEffort(draft.effort ?? '');
              setStartDate(draft.startDate ?? '');
              setDaily(draft.daily ?? '');
              setLimitDate(draft.limitDate ?? '');
              setMargin(draft.margin ?? '0');
              if (draft.calendar) {
                setCalendar(draft.calendar);
              }
            }}
          />

          <p className="tic-premise">
            Estimativa feita neste navegador, sem cadastro e sem enviar seus dados.
          </p>
        </section>
      </div>
    </div>
  );
}
