import { useEffect, useMemo, useState } from 'react';
import {
  DomainError,
  RULE_VERSION,
  calculateCapacity,
  calculateGroupAvailability,
  compareCapacityScenarios,
  formatMinutes,
  formatMinutesAsDecimal,
  parseDecimalHoursToMinutes,
  parseInteger,
  type ToolExportSnapshot,
} from '@7venbox/tic-domain';
import { Button, Disclosure, ExportPanel, Field, ResultSummary } from '@7venbox/ui';
import { hoursExportHandlers } from '../lib/exporters.ts';
import {
  clearScheduleHoursHandoff,
  readScheduleHoursHandoff,
  saveCapacityHandoff,
  type ScheduleHoursHandoff,
} from '../lib/handoff.ts';
import { LocalDraftControl } from './LocalDraftControl.tsx';
import { SaveActivityControl } from './SaveActivityControl.tsx';
import { TicToolSidebar } from './TicToolSidebar.tsx';
import { ToolRatingWidget } from './ToolRatingWidget.tsx';

interface CapacityDraft {
  readonly mode: CapacityMode;
  readonly need: string;
  readonly offer: string;
  readonly offerA: string;
  readonly offerB: string;
}

export type CapacityMode = 'direto' | 'cenarios';

const MODES: readonly {
  readonly id: CapacityMode;
  readonly label: string;
  readonly title: string;
  readonly question: string;
}[] = [
  {
    id: 'direto',
    label: 'Saldo direto',
    title: 'Calculadora de capacidade de equipe',
    question: 'As horas disponíveis atendem à demanda da semana?',
  },
  {
    id: 'cenarios',
    label: 'Comparar cenários',
    title: 'Comparar cenários de capacidade',
    question: 'Qual disponibilidade cobre melhor a mesma demanda?',
  },
];

const ALLOWLISTED_MODES = new Set<string>(MODES.map((m) => m.id));

function parseModeFromUrl(): CapacityMode {
  if (typeof window === 'undefined') {
    return 'direto';
  }
  const param = new URLSearchParams(window.location.search).get('modo');
  if (param && ALLOWLISTED_MODES.has(param)) {
    return param as CapacityMode;
  }
  return 'direto';
}

function nowIso(): string {
  return new Date().toISOString();
}

function formatBalanceHeadline(balanceMinutes: number): string {
  if (balanceMinutes < 0) {
    return `Faltam ${formatMinutes(Math.abs(balanceMinutes))}`;
  }
  if (balanceMinutes > 0) {
    return `Sobram ${formatMinutes(balanceMinutes)}`;
  }
  return '0h';
}

export function CapacityCalculatorApp() {
  const [mode, setMode] = useState<CapacityMode>('direto');

  // Shared demand baseline
  const [need, setNeed] = useState('');

  // Mode 1: Direct balance
  const [offer, setOffer] = useState('');
  const [groupPeople, setGroupPeople] = useState('');
  const [groupHours, setGroupHours] = useState('');
  const [groupAbsence, setGroupAbsence] = useState('0');
  const [groupOverhead, setGroupOverhead] = useState('0');

  // Mode 2: Scenarios A / B with single-step undo on B
  const [offerA, setOfferA] = useState('');
  const [offerB, setOfferB] = useState('');
  const [prevOfferB, setPrevOfferB] = useState<string | null>(null);

  // Explicit opt-in handoff banner from Escalas
  const [handoff, setHandoff] = useState<ScheduleHoursHandoff | null>(null);

  useEffect(() => {
    setMode(parseModeFromUrl());
    const incoming = readScheduleHoursHandoff();
    if (incoming) {
      setHandoff(incoming);
    }
  }, []);

  function selectMode(nextMode: CapacityMode): void {
    setMode(nextMode);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.search = nextMode === 'direto' ? '' : `?modo=${nextMode}`;
      window.history.replaceState(null, '', url.pathname + url.search);
    }
  }

  function applyHandoff(): void {
    if (!handoff) {
      return;
    }
    setOffer(formatMinutesAsDecimal(handoff.plannedMinutes));
    clearScheduleHoursHandoff();
    setHandoff(null);
  }

  function dismissHandoff(): void {
    clearScheduleHoursHandoff();
    setHandoff(null);
  }

  // Optional group breakdown evaluation
  const groupEval = useMemo(() => {
    if (groupPeople.trim() === '' || groupHours.trim() === '') {
      return { status: 'incomplete' as const, result: null, error: null };
    }
    try {
      const result = calculateGroupAvailability({
        people: parseInteger(groupPeople, 0, 1000, 'Pessoas'),
        hoursPerPersonMinutes: parseDecimalHoursToMinutes(groupHours, 168),
        absenceMinutes:
          groupAbsence.trim() === '' ? 0 : parseDecimalHoursToMinutes(groupAbsence, 100_000),
        overheadPercent:
          groupOverhead.trim() === '' ? 0 : parseInteger(groupOverhead, 0, 90, 'Reserva'),
      });
      return { status: 'valid' as const, result, error: null };
    } catch (err) {
      const message =
        err instanceof DomainError ? err.message : 'Revise os dados de disponibilidade da equipe.';
      return { status: 'invalid' as const, result: null, error: message };
    }
  }, [groupPeople, groupHours, groupAbsence, groupOverhead]);

  // Keep direct offer aligned whenever the user completes the breakdown
  const effectiveOfferMinutes = groupEval.result ? groupEval.result.effectiveMinutes : null;

  const directEval = useMemo(() => {
    if (need.trim() === '') {
      return { status: 'incomplete' as const, result: null, error: null };
    }
    if (groupEval.status === 'invalid') {
      return { status: 'invalid' as const, result: null, error: groupEval.error };
    }
    const rawOffer = offer.trim();
    if (rawOffer === '' && effectiveOfferMinutes === null) {
      return { status: 'incomplete' as const, result: null, error: null };
    }

    try {
      const needMinutes = parseDecimalHoursToMinutes(need, 100_000);
      const offerMinutes =
        effectiveOfferMinutes !== null
          ? effectiveOfferMinutes
          : parseDecimalHoursToMinutes(rawOffer, 100_000);
      const result = calculateCapacity({ needMinutes, offerMinutes });
      return { status: 'valid' as const, result, error: null };
    } catch (err) {
      const message = err instanceof DomainError ? err.message : 'Revise as horas informadas.';
      return { status: 'invalid' as const, result: null, error: message };
    }
  }, [need, offer, effectiveOfferMinutes, groupEval.status, groupEval.error]);

  const compareEval = useMemo(() => {
    if (need.trim() === '' || offerA.trim() === '' || offerB.trim() === '') {
      return { status: 'incomplete' as const, result: null, error: null };
    }
    try {
      const result = compareCapacityScenarios({
        needMinutes: parseDecimalHoursToMinutes(need, 100_000),
        scenarioAOfferMinutes: parseDecimalHoursToMinutes(offerA, 100_000),
        scenarioBOfferMinutes: parseDecimalHoursToMinutes(offerB, 100_000),
      });
      return { status: 'valid' as const, result, error: null };
    } catch (err) {
      const message = err instanceof DomainError ? err.message : 'Revise os cenários informados.';
      return { status: 'invalid' as const, result: null, error: message };
    }
  }, [need, offerA, offerB]);

  function applyGroupToOffer(): void {
    if (!groupEval.result) {
      return;
    }
    setOffer(formatMinutesAsDecimal(groupEval.result.effectiveMinutes));
  }

  function transferToSchedule(): void {
    if (!directEval.result) {
      return;
    }
    saveCapacityHandoff({
      needMinutes: directEval.result.needMinutes,
      offerMinutes: directEval.result.offerMinutes,
      sourceLabel: 'Capacidade de equipe',
    });
    window.location.assign('/planejador-de-escalas');
  }

  const activeMeta = MODES.find((item) => item.id === mode) ?? MODES[0];

  const directSnapshot: ToolExportSnapshot | null = directEval.result
    ? {
        title: 'Calculadora de capacidade de equipe',
        modeLabel: 'Saldo direto',
        primaryLabel: 'Saldo de horas',
        primaryValue: formatBalanceHeadline(directEval.result.balanceMinutes),
        toolId: 'capacidade',
        toolPath: '/calculadora-de-capacidade',
        context:
          directEval.result.balanceMinutes === 0
            ? `${formatMinutes(directEval.result.needMinutes)} necessárias e disponíveis.`
            : `${formatMinutes(directEval.result.needMinutes)} necessárias contra ${formatMinutes(directEval.result.offerMinutes)} disponíveis.`,
        premises: [
          'Horas disponíveis não garantem cobertura simultânea dos turnos.',
          'Diferencia horas nominais, ausências e reserva opcional de rotina.',
        ],
        facts: [
          { label: 'Horas necessárias', value: formatMinutes(directEval.result.needMinutes) },
          { label: 'Horas disponíveis', value: formatMinutes(directEval.result.offerMinutes) },
          ...(groupEval.result
            ? [
                {
                  label: 'Capacidade nominal',
                  value: formatMinutes(groupEval.result.nominalMinutes),
                },
                { label: 'Ausências', value: formatMinutes(groupEval.result.absenceMinutes) },
                {
                  label: `Reserva (${groupEval.result.overheadPercent}%)`,
                  value: formatMinutes(groupEval.result.overheadMinutes),
                },
              ]
            : []),
        ],
        ruleVersion: RULE_VERSION,
        generatedAtIso: nowIso(),
      }
    : null;

  const compareSnapshot: ToolExportSnapshot | null = compareEval.result
    ? {
        toolId: 'capacidade',
        toolPath: '/calculadora-de-capacidade',
        title: 'Comparar cenários de capacidade',
        modeLabel: 'Cenários A e B',
        primaryLabel: 'Diferença (B em relação a A)',
        primaryValue: formatMinutes(compareEval.result.deltaBvsAMinutes),
        context: `Demanda comum de ${formatMinutes(compareEval.result.scenarioA.needMinutes)}.`,
        premises: [
          'Horas disponíveis não garantem cobertura simultânea dos turnos.',
          'O cenário A permanece preservado ao ajustar o cenário B.',
        ],
        facts: [
          {
            label: 'Demanda comum',
            value: formatMinutes(compareEval.result.scenarioA.needMinutes),
          },
          {
            label: 'Cenário A disponível',
            value: formatMinutes(compareEval.result.scenarioA.offerMinutes),
          },
          {
            label: 'Cenário B disponível',
            value: formatMinutes(compareEval.result.scenarioB.offerMinutes),
          },
        ],
        tableHeaders: ['Cenário', 'Demanda', 'Disponível', 'Saldo'],
        tableRows: [
          [
            'Cenário A',
            formatMinutes(compareEval.result.scenarioA.needMinutes),
            formatMinutes(compareEval.result.scenarioA.offerMinutes),
            formatBalanceHeadline(compareEval.result.scenarioA.balanceMinutes),
          ],
          [
            'Cenário B',
            formatMinutes(compareEval.result.scenarioB.needMinutes),
            formatMinutes(compareEval.result.scenarioB.offerMinutes),
            formatBalanceHeadline(compareEval.result.scenarioB.balanceMinutes),
          ],
        ],
        ruleVersion: RULE_VERSION,
        generatedAtIso: nowIso(),
      }
    : null;

  return (
    <div className="tic-workspace">
      <TicToolSidebar
        activeModule="capacity"
        activeMode={mode}
        onSelectMode={(next) => {
          if (ALLOWLISTED_MODES.has(next)) {
            selectMode(next as CapacityMode);
          }
        }}
      />

      <div className="tic-tool-shell">
        <div className="tic-tool-head">
          <h1 className="tic-h1">{activeMeta?.title}</h1>
          <p className="tic-tool-head__question">{activeMeta?.question}</p>
          <nav className="tic-mobile-modes" aria-label="Modos de capacidade">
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

        {handoff ? (
          <section className="tic-handoff-banner" aria-label="Resumo de escala recebido">
            <p className="tic-handoff-banner__text">
              Total trazido de <strong>{handoff.sourceLabel}</strong>:{' '}
              <strong>{formatMinutes(handoff.plannedMinutes)}</strong> ({handoff.assignedPeople}{' '}
              {handoff.assignedPeople === 1 ? 'pessoa escalada' : 'pessoas escaladas'}). Horas
              planejadas não são disponibilidade confirmada.
            </p>
            <div className="tic-handoff-banner__actions">
              <Button
                content="text"
                variant="primary"
                label="Usar como disponíveis"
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

        <section className="tic-form-surface" aria-label={activeMeta?.label}>
          {mode === 'direto' ? (
            <>
              <div className="tic-form-grid">
                <div className="tic-field-pair">
                  <Field
                    id="cap-need"
                    label="Horas necessárias por semana"
                    unit="h"
                    type="text"
                    inputMode="decimal"
                    placeholder="120"
                    value={need}
                    onChange={(e) => setNeed(e.target.value)}
                  />
                  <Field
                    id="cap-offer"
                    label="Horas disponíveis por semana"
                    unit="h"
                    type="text"
                    inputMode="decimal"
                    placeholder="108"
                    value={
                      groupEval.result
                        ? formatMinutesAsDecimal(groupEval.result.effectiveMinutes)
                        : offer
                    }
                    onChange={(e) => {
                      setGroupPeople('');
                      setGroupHours('');
                      setOffer(e.target.value);
                    }}
                  />
                </div>

                <Disclosure summary="Detalhar disponibilidade">
                  <div className="tic-form-grid">
                    <div className="tic-field-pair">
                      <Field
                        id="cap-people"
                        label="Pessoas na equipe"
                        type="text"
                        inputMode="numeric"
                        placeholder="3"
                        value={groupPeople}
                        onChange={(e) => setGroupPeople(e.target.value)}
                      />
                      <Field
                        id="cap-hours-person"
                        label="Horas por pessoa"
                        unit="h"
                        type="text"
                        inputMode="decimal"
                        placeholder="40"
                        value={groupHours}
                        onChange={(e) => setGroupHours(e.target.value)}
                      />
                    </div>
                    <div className="tic-field-pair">
                      <Field
                        id="cap-absence"
                        label="Ausências planejadas"
                        unit="h"
                        type="text"
                        inputMode="decimal"
                        placeholder="12"
                        value={groupAbsence}
                        onChange={(e) => setGroupAbsence(e.target.value)}
                      />
                      <Field
                        id="cap-overhead"
                        label="Reserva para rotina e imprevistos"
                        unit="%"
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={groupOverhead}
                        onChange={(e) => setGroupOverhead(e.target.value)}
                      />
                    </div>
                    {groupEval.result ? (
                      <>
                        <p className="tic-premise">
                          Nominal: {formatMinutes(groupEval.result.nominalMinutes)} · Após
                          ausências: {formatMinutes(groupEval.result.afterAbsenceMinutes)} ·
                          Efetiva:{' '}
                          <strong>{formatMinutes(groupEval.result.effectiveMinutes)}</strong>.
                        </p>
                        <div>
                          <Button
                            content="text"
                            variant="secondary"
                            label="Fixar valor efetivo"
                            onClick={applyGroupToOffer}
                          />
                        </div>
                      </>
                    ) : null}
                  </div>
                </Disclosure>
              </div>

              {directEval.error ? (
                <p
                  className="tic-field__error"
                  role="alert"
                  style={{ marginTop: 'var(--space-4)' }}
                >
                  {directEval.error}
                </p>
              ) : null}

              <div aria-live="polite">
                {directEval.result && directSnapshot ? (
                  <>
                    <ResultSummary
                      label="Saldo de horas"
                      value={formatBalanceHeadline(directEval.result.balanceMinutes)}
                      context={
                        directEval.result.balanceMinutes === 0
                          ? 'Horas necessárias e disponíveis estão em equilíbrio. Horas disponíveis não garantem cobertura dos turnos.'
                          : 'Horas disponíveis não garantem cobertura simultânea dos turnos.'
                      }
                      facts={[
                        {
                          label: 'Horas necessárias',
                          value: formatMinutes(directEval.result.needMinutes),
                        },
                        {
                          label: 'Horas disponíveis',
                          value: formatMinutes(directEval.result.offerMinutes),
                        },
                        ...(directEval.result.utilizationPercent !== null
                          ? [
                              {
                                label: 'Carga sobre a capacidade efetiva',
                                value: `${String(directEval.result.utilizationPercent).replace('.', ',')}%`,
                              },
                            ]
                          : []),
                      ]}
                      actions={
                        <>
                          <ExportPanel snapshot={directSnapshot} handlers={hoursExportHandlers} />
                          <div className="tic-actions-row">
                            <Button
                              content="text"
                              variant="secondary"
                              label="Comparar cenários"
                              onClick={() => {
                                setOfferA(
                                  formatMinutesAsDecimal(directEval.result?.offerMinutes ?? 0),
                                );
                                setOfferB(
                                  formatMinutesAsDecimal(directEval.result?.needMinutes ?? 0),
                                );
                                selectMode('cenarios');
                              }}
                            />
                            <Button
                              content="text"
                              variant="tertiary"
                              label="Planejar escala com esta referência"
                              onClick={transferToSchedule}
                            />
                          </div>
                        </>
                      }
                    />
                    <SaveActivityControl
                      toolId="capacidade"
                      ruleVersion={RULE_VERSION}
                      defaultTitle={`Capacidade: ${formatBalanceHeadline(directEval.result.balanceMinutes)}`}
                      snapshot={{
                        mode: 'direto',
                        summary: `${formatBalanceHeadline(directEval.result.balanceMinutes)} (${formatMinutes(directEval.result.offerMinutes)} disp. / ${formatMinutes(directEval.result.needMinutes)} nec.)`,
                        needMinutes: directEval.result.needMinutes,
                        offerMinutes: directEval.result.offerMinutes,
                      }}
                    />
                    <ToolRatingWidget
                      toolId="capacidade"
                      resultEventId={`cap-dir-${directEval.result.needMinutes}-${directEval.result.offerMinutes}`}
                    />
                  </>
                ) : null}
              </div>

              <div className="tic-utility-row" role="group" aria-label="Exemplos e limpeza">
                <Button
                  content="text"
                  variant="tertiary"
                  label="Exemplo com ausências"
                  onClick={() => {
                    setNeed('120');
                    setGroupPeople('3');
                    setGroupHours('40');
                    setGroupAbsence('12');
                    setGroupOverhead('0');
                    setOffer('108');
                  }}
                />
                <Button
                  content="text"
                  variant="tertiary"
                  label="Exemplo de equilíbrio"
                  onClick={() => {
                    setNeed('120');
                    setGroupPeople('3');
                    setGroupHours('40');
                    setGroupAbsence('0');
                    setGroupOverhead('0');
                    setOffer('120');
                  }}
                />
                <Button
                  content="text"
                  variant="tertiary"
                  label="Limpar campos"
                  onClick={() => {
                    setNeed('');
                    setOffer('');
                    setGroupPeople('');
                    setGroupHours('');
                    setGroupAbsence('0');
                    setGroupOverhead('0');
                  }}
                />
              </div>
            </>
          ) : (
            <>
              <div className="tic-form-grid">
                <Field
                  id="cap-shared-need"
                  label="Demanda comum por semana"
                  unit="h"
                  type="text"
                  inputMode="decimal"
                  placeholder="120"
                  value={need}
                  onChange={(e) => setNeed(e.target.value)}
                />
                <div className="tic-field-pair">
                  <Field
                    id="cap-scenario-a"
                    label="Cenário A (horas disponíveis)"
                    unit="h"
                    type="text"
                    inputMode="decimal"
                    placeholder="120"
                    value={offerA}
                    onChange={(e) => setOfferA(e.target.value)}
                  />
                  <Field
                    id="cap-scenario-b"
                    label="Cenário B (horas disponíveis)"
                    unit="h"
                    type="text"
                    inputMode="decimal"
                    placeholder="110"
                    value={offerB}
                    onChange={(e) => {
                      setPrevOfferB(offerB);
                      setOfferB(e.target.value);
                    }}
                  />
                </div>
              </div>

              {compareEval.error ? (
                <p
                  className="tic-field__error"
                  role="alert"
                  style={{ marginTop: 'var(--space-4)' }}
                >
                  {compareEval.error}
                </p>
              ) : null}

              <div aria-live="polite">
                {compareEval.result && compareSnapshot ? (
                  <>
                    <ResultSummary
                      label="Diferença do cenário B para o A"
                      value={formatMinutes(compareEval.result.deltaBvsAMinutes)}
                      context={`Cenário A: ${formatBalanceHeadline(compareEval.result.scenarioA.balanceMinutes)}. Cenário B: ${formatBalanceHeadline(compareEval.result.scenarioB.balanceMinutes)}.`}
                      facts={[
                        {
                          label: 'Cenário A disponível',
                          value: formatMinutes(compareEval.result.scenarioA.offerMinutes),
                        },
                        {
                          label: 'Cenário B disponível',
                          value: formatMinutes(compareEval.result.scenarioB.offerMinutes),
                        },
                        {
                          label: 'Demanda comum',
                          value: formatMinutes(compareEval.result.scenarioA.needMinutes),
                        },
                      ]}
                      actions={
                        <>
                          <ExportPanel snapshot={compareSnapshot} handlers={hoursExportHandlers} />
                          {prevOfferB !== null ? (
                            <div className="tic-actions-row">
                              <Button
                                content="text"
                                variant="tertiary"
                                label="Desfazer ajuste em B"
                                onClick={() => {
                                  setOfferB(prevOfferB);
                                  setPrevOfferB(null);
                                }}
                              />
                            </div>
                          ) : null}
                        </>
                      }
                    />
                    <SaveActivityControl
                      toolId="capacidade"
                      ruleVersion={RULE_VERSION}
                      defaultTitle={`Cenários A/B: ${formatMinutes(compareEval.result.deltaBvsAMinutes)}`}
                      snapshot={{
                        mode: 'cenarios',
                        summary: `Diferença B vs A: ${formatMinutes(compareEval.result.deltaBvsAMinutes)}`,
                        deltaBvsAMinutes: compareEval.result.deltaBvsAMinutes,
                      }}
                    />
                    <ToolRatingWidget
                      toolId="capacidade"
                      resultEventId={`cap-ab-${compareEval.result.scenarioA.offerMinutes}-${compareEval.result.scenarioB.offerMinutes}`}
                    />
                  </>
                ) : null}
              </div>

              <div className="tic-utility-row" role="group" aria-label="Exemplos e limpeza">
                <Button
                  content="text"
                  variant="tertiary"
                  label="Usar exemplo A/B"
                  onClick={() => {
                    setNeed('120');
                    setOfferA('120');
                    setOfferB('110');
                    setPrevOfferB(null);
                  }}
                />
                <Button
                  content="text"
                  variant="tertiary"
                  label="Limpar campos"
                  onClick={() => {
                    setNeed('');
                    setOfferA('');
                    setOfferB('');
                    setPrevOfferB(null);
                  }}
                />
              </div>
            </>
          )}

          <LocalDraftControl<CapacityDraft>
            toolId="capacidade"
            getSnapshot={() => ({
              mode,
              need,
              offer,
              offerA,
              offerB,
            })}
            onRestore={(draft) => {
              if (draft.mode === 'direto' || draft.mode === 'cenarios') {
                selectMode(draft.mode);
              }
              setNeed(draft.need ?? '');
              setOffer(draft.offer ?? '');
              setOfferA(draft.offerA ?? '');
              setOfferB(draft.offerB ?? '');
            }}
          />

          <p className="tic-premise">
            Cálculo feito neste navegador, sem cadastro e sem enviar dados da sua equipe.
          </p>
        </section>
      </div>
    </div>
  );
}
