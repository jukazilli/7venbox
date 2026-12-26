import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DomainError,
  RULE_VERSION,
  calculateShiftNetMinutes,
  deduplicatePersonNames,
  formatCivilDateIso,
  formatCivilDatePtBr,
  formatClock,
  formatMinutes,
  generateSchedule,
  normalizeScheduleInput,
  parseCivilDate,
  parseClock,
  parseInteger,
  reviewSchedule,
  suggestCoverageShifts,
  addScheduleAssignment,
  type GeneratedScheduleResult,
  type PauseMode,
  type ScheduleAssignment,
  type ScheduleInput,
  type ScheduleMode,
  type ScheduleOperationInput,
  type SchedulePattern,
  type SchedulePersonInput,
  type ScheduleRotation,
  type ScheduleShiftInput,
  type ToolExportSnapshot,
} from '@7venbox/tic-domain';
import {
  Button,
  ExportPanel,
  Field,
  ResultSummary,
  WizardShell,
  type WizardStepDefinition,
} from '@7venbox/ui';
import { hoursExportHandlers } from '../lib/exporters.ts';
import {
  clearCapacityHandoff,
  readCapacityHandoff,
  saveScheduleHoursHandoff,
  type CapacityHandoff,
} from '../lib/handoff.ts';
import { SaveActivityControl } from './SaveActivityControl.tsx';
import { ToolRatingWidget } from './ToolRatingWidget.tsx';

type StepId = 'tipo' | 'datas' | 'jornadas' | 'equipe' | 'regras' | 'resultado';

const STEP_ORDER: readonly StepId[] = [
  'tipo',
  'datas',
  'jornadas',
  'equipe',
  'regras',
  'resultado',
];

const STEP_META: Readonly<
  Record<StepId, { readonly label: string; readonly title: string; readonly description: string }>
> = {
  tipo: {
    label: 'Tipo',
    title: 'Que tipo de escala você vai montar?',
    description: 'Escolha o formato da sua escala ou carregue um modelo pronto para começar.',
  },
  datas: {
    label: 'Datas',
    title: 'Quais datas entram na escala?',
    description: 'Selecione de 1 a 7 datas dentro de um período de 31 dias.',
  },
  jornadas: {
    label: 'Jornadas',
    title: 'Quais são os horários e pausas?',
    description: 'Defina entrada, saída, virada de dia e pausa para cada data.',
  },
  equipe: {
    label: 'Equipe',
    title: 'Quem está disponível?',
    description: 'Os nomes ficam apenas na memória desta aba e não são salvos no navegador.',
  },
  regras: {
    label: 'Regras',
    title: 'Quais limites e repetições aplicar?',
    description: 'Padrões de planejamento editáveis. Não constituem certificação trabalhista.',
  },
  resultado: {
    label: 'Resultado',
    title: 'Escala sugerida e ajustes',
    description: 'Fixe pessoas, remova atribuições ou recalcule preservando o que foi fixado.',
  },
};

function makeShiftDefault(id: string, date: string, mode: ScheduleMode): ScheduleShiftInput {
  return {
    id,
    date,
    start: '08:00',
    end: '12:00',
    next: false,
    pause: true,
    pauseMode: mode === 'coverage' ? 'auto' : 'fixed',
    pauseStart: '10:00',
    pauseEnd: '10:30',
    pauseMinutes: 30,
    pauseFrom: '09:00',
    pauseTo: '11:00',
    count: null,
  };
}

function makeSpecial16Example(): ScheduleInput {
  const dates = ['2026-12-24', '2026-12-31'];
  return {
    mode: 'special',
    dates,
    shifts: dates.flatMap((date, idx) => [
      {
        id: `m-${idx}`,
        date,
        start: '08:00',
        end: '12:00',
        next: false,
        pause: true,
        pauseMode: 'fixed',
        pauseStart: '10:30',
        pauseEnd: '11:00',
        count: null,
      },
      {
        id: `a-${idx}`,
        date,
        start: '13:30',
        end: '18:00',
        next: false,
        pause: true,
        pauseMode: 'fixed',
        pauseStart: '15:30',
        pauseEnd: '16:00',
        count: null,
      },
    ]),
    people: Array.from({ length: 16 }, (_, i) => ({
      id: `p${i + 1}`,
      label: `Pessoa ${i + 1}`,
      availability: {},
    })),
    rules: {
      multi: false,
      rotation: 'alternate',
      maxDay: 480,
      maxWeek: 2400,
      rest: 660,
      intraGap: 0,
      pattern: 'none',
      distributeRest: true,
    },
  };
}

function makeCoverage24hExample(): ScheduleInput {
  const date = '2026-12-24';
  const rows: readonly [string, string, string, string][] = [
    ['00:00', '08:00', '01:00', '07:00'],
    ['08:00', '16:00', '09:00', '15:00'],
    ['16:00', '00:00', '17:00', '23:00'],
  ];
  return {
    mode: 'coverage',
    dates: [date],
    operations: [{ date, start: '00:00', end: '00:00', next: true, required: 2 }],
    shifts: rows.map(([start, end, from, to], idx) => ({
      id: `t-${idx}`,
      date,
      start,
      end,
      next: idx === 2,
      pause: true,
      pauseMode: 'auto',
      pauseMinutes: 60,
      pauseFrom: from,
      pauseTo: to,
      pauseStart: from,
      pauseEnd: formatClock(parseClock(from) + 60),
      count: null,
    })),
    people: Array.from({ length: 10 }, (_, i) => ({
      id: `p${i + 1}`,
      label: `Pessoa ${i + 1}`,
      availability: {},
    })),
    rules: {
      multi: false,
      rotation: 'alternate',
      maxDay: 480,
      maxWeek: 2400,
      rest: 660,
      intraGap: 0,
      pattern: 'none',
      distributeRest: true,
    },
  };
}

function makeWeekly5x2Example(): ScheduleInput {
  const start = parseCivilDate('2026-12-21');
  const dates = Array.from({ length: 7 }, (_, i) => formatCivilDateIso(start + i));
  return {
    mode: 'weekly',
    dates,
    shifts: dates.map((date, idx) => ({
      id: `w-${idx}`,
      date,
      start: '08:00',
      end: '12:00',
      next: false,
      pause: false,
      pauseMode: 'fixed',
      pauseStart: '10:00',
      pauseEnd: '10:30',
      count: 1,
    })),
    people: [
      { id: 'p1', label: 'Ana', availability: {} },
      { id: 'p2', label: 'Bruno', availability: {} },
      { id: 'p3', label: 'Carla', availability: {} },
    ],
    rules: {
      multi: false,
      rotation: 'repeat',
      maxDay: 480,
      maxWeek: 2400,
      rest: 660,
      intraGap: 0,
      pattern: '5x2',
      distributeRest: true,
    },
  };
}

interface ColumnCheckboxProps {
  readonly checked: boolean;
  readonly indeterminate: boolean;
  readonly label: string;
  readonly onChange: (checked: boolean) => void;
}

function ColumnCheckbox({ checked, indeterminate, label, onChange }: ColumnCheckboxProps) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      aria-label={label}
      onChange={(e) => onChange(e.target.checked)}
    />
  );
}

function formatMinuteOfDay(totalMinutes: number): string {
  return formatClock(((totalMinutes % 1440) + 1440) % 1440);
}

export function ScheduleWizardApp() {
  const nextIdRef = useRef(200);
  const allocId = (prefix: string): string => {
    nextIdRef.current += 1;
    return `${prefix}-${nextIdRef.current}`;
  };

  const [activeStep, setActiveStep] = useState<StepId>('tipo');
  const [completedSteps, setCompletedSteps] = useState<readonly StepId[]>([]);
  const [errorSummary, setErrorSummary] = useState<string | null>(null);

  // Core schedule draft state (in-memory only, zero localStorage of names)
  const [mode, setMode] = useState<ScheduleMode>('special');
  const [dates, setDates] = useState<readonly string[]>(['2026-12-24']);
  const [newDateInput, setNewDateInput] = useState('2026-12-31');
  const [weeklyStartDate, setWeeklyStartDate] = useState('2026-12-21');
  const [confirmRemoveDate, setConfirmRemoveDate] = useState<string | null>(null);
  const [confirmReplicateDate, setConfirmReplicateDate] = useState<string | null>(null);

  const [operations, setOperations] = useState<readonly ScheduleOperationInput[]>([]);
  const [shifts, setShifts] = useState<readonly ScheduleShiftInput[]>([
    makeShiftDefault('s-1', '2026-12-24', 'special'),
  ]);
  const [people, setPeople] = useState<readonly SchedulePersonInput[]>([]);
  const [newPersonName, setNewPersonName] = useState('');
  const [mobileAvailDate, setMobileAvailDate] = useState('2026-12-24');

  // Rules
  const [rotation, setRotation] = useState<ScheduleRotation>('alternate');
  const [pattern, setPattern] = useState<SchedulePattern>('none');
  const [cycleWork, setCycleWork] = useState('4');
  const [cycleOff, setCycleOff] = useState('2');
  const [cycleAnchor, setCycleAnchor] = useState('2026-12-21');
  const [multiSameDay, setMultiSameDay] = useState(false);
  const [intraGapMin, setIntraGapMin] = useState('60');
  const [maxDayHours, setMaxDayHours] = useState('8');
  const [maxWeekHours, setMaxWeekHours] = useState('40');
  const [restHours, setRestHours] = useState('11');

  // Result + single-step undo snapshot + manual add controls
  const [generated, setGenerated] = useState<GeneratedScheduleResult | null>(null);
  const [previousAssignments, setPreviousAssignments] = useState<
    readonly ScheduleAssignment[] | null
  >(null);
  const [manualPersonId, setManualPersonId] = useState('');
  const [manualShiftId, setManualShiftId] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [resultView, setResultView] = useState<'date' | 'person'>('date');
  const [resultSearch, setResultSearch] = useState('');

  // Opt-in handoff banner from Capacidade
  const [handoff, setHandoff] = useState<CapacityHandoff | null>(null);

  useEffect(() => {
    const incoming = readCapacityHandoff();
    if (incoming) {
      setHandoff(incoming);
    }
  }, []);

  const dedupedPeople = useMemo(() => deduplicatePersonNames(people), [people]);

  function invalidateResult(): void {
    setGenerated(null);
    setPreviousAssignments(null);
    setManualError(null);
  }

  function applyDraftFromInput(input: ScheduleInput): void {
    setMode(input.mode);
    setDates(input.dates);
    setMobileAvailDate(input.dates[0] ?? '2026-12-24');
    setOperations(input.operations ?? []);
    setShifts(input.shifts);
    setPeople(input.people);
    setRotation(input.rules.rotation ?? 'alternate');
    setPattern(input.rules.pattern ?? 'none');
    setCycleWork(String(input.rules.cycleWork ?? 4));
    setCycleOff(String(input.rules.cycleOff ?? 2));
    setCycleAnchor(input.rules.anchor ?? input.dates[0] ?? '2026-12-21');
    setMultiSameDay(Boolean(input.rules.multi));
    setIntraGapMin(String(input.rules.intraGap ?? 0));
    setMaxDayHours(String(Math.round(input.rules.maxDay / 60)));
    setMaxWeekHours(String(Math.round(input.rules.maxWeek / 60)));
    setRestHours(String(Math.round(input.rules.rest / 60)));
    setErrorSummary(null);
    setManualError(null);
    setPreviousAssignments(null);
  }

  function loadExampleAndGenerate(input: ScheduleInput): void {
    applyDraftFromInput(input);
    const result = generateSchedule(input);
    setGenerated(result);
    setCompletedSteps(['tipo', 'datas', 'jornadas', 'equipe', 'regras']);
    setActiveStep('resultado');
  }

  function buildScheduleInput(): ScheduleInput {
    const maxDay = parseInteger(maxDayHours, 1, 24, 'Limite diário (h)') * 60;
    const maxWeek = parseInteger(maxWeekHours, 1, 168, 'Limite semanal (h)') * 60;
    const rest = parseInteger(restHours, 0, 36, 'Descanso entre dias (h)') * 60;
    const intraGap = multiSameDay
      ? parseInteger(intraGapMin, 0, 720, 'Intervalo entre jornadas (min)')
      : 0;

    return {
      mode,
      dates,
      shifts,
      ...(mode === 'coverage' ? { operations } : {}),
      people: dedupedPeople,
      rules: {
        maxDay,
        maxWeek,
        rest: mode !== 'special' && pattern === '12x36' ? Math.max(rest, 2160) : rest,
        intraGap,
        multi: multiSameDay,
        rotation,
        pattern: mode === 'special' ? 'none' : pattern,
        distributeRest: true,
        ...(mode !== 'special' && ['4x2', '2x2', 'custom'].includes(pattern)
          ? {
              cycleWork: parseInteger(cycleWork, 1, 31, 'Dias de trabalho'),
              cycleOff: parseInteger(cycleOff, 1, 31, 'Dias de folga'),
              anchor: cycleAnchor,
            }
          : {}),
      },
    };
  }

  function markCompleted(stepId: StepId): void {
    setCompletedSteps((prev) => (prev.includes(stepId) ? prev : [...prev, stepId]));
  }

  function validateAndAdvance(): void {
    setErrorSummary(null);
    try {
      if (activeStep === 'tipo') {
        markCompleted('tipo');
        setActiveStep('datas');
        return;
      }

      if (activeStep === 'datas') {
        if (dates.length === 0 || dates.length > 7) {
          throw new DomainError('INVALID_SCHEDULE_INPUT', 'Selecione de 1 a 7 datas.');
        }
        const sorted = [...dates].sort((a, b) => a.localeCompare(b));
        const first = sorted[0];
        const last = sorted.at(-1);
        if (first && last && parseCivilDate(last) - parseCivilDate(first) >= 31) {
          throw new DomainError('INVALID_SCHEDULE_INPUT', 'Selecione datas dentro de 31 dias.');
        }
        // Ensure every selected date has at least one shift draft and operation (if coverage)
        setShifts((prev) => {
          const next = [...prev];
          for (const d of sorted) {
            if (!next.some((s) => s.date === d)) {
              next.push(makeShiftDefault(allocId('s'), d, mode));
            }
          }
          return next;
        });
        if (mode === 'coverage') {
          setOperations((prev) =>
            sorted.map(
              (d) =>
                prev.find((op) => op.date === d) ?? {
                  date: d,
                  start: '00:00',
                  end: '00:00',
                  next: true,
                  required: 1,
                },
            ),
          );
        }
        if (!sorted.includes(mobileAvailDate)) {
          setMobileAvailDate(sorted[0] ?? '');
        }
        markCompleted('datas');
        setActiveStep('jornadas');
        return;
      }

      if (activeStep === 'jornadas') {
        normalizeScheduleInput(
          {
            mode,
            dates,
            shifts,
            ...(mode === 'coverage' ? { operations } : {}),
            people: dedupedPeople,
            rules: { maxDay: 480, maxWeek: 2400, rest: 660 },
          },
          { requireTeam: false },
        );
        markCompleted('jornadas');
        setActiveStep('equipe');
        return;
      }

      if (activeStep === 'equipe') {
        if (dedupedPeople.length === 0) {
          throw new DomainError('INVALID_SCHEDULE_INPUT', 'Inclua pelo menos 1 pessoa na equipe.');
        }
        markCompleted('equipe');
        setActiveStep('regras');
        return;
      }

      if (activeStep === 'regras') {
        const input = buildScheduleInput();
        const result = generateSchedule(input);
        setGenerated(result);
        setPreviousAssignments(null);
        markCompleted('regras');
        setActiveStep('resultado');
        return;
      }

      if (activeStep === 'resultado') {
        // Recalculate preserving locked assignments
        const input = buildScheduleInput();
        const locks = generated ? generated.assignments.filter((a) => a.fixed) : [];
        const previous = generated ? generated.assignments : [];
        const result = generateSchedule(input, locks, previous);
        setPreviousAssignments(previous);
        setGenerated(result);
      }
    } catch (err) {
      setErrorSummary(err instanceof Error ? err.message : 'Revise os campos desta etapa.');
    }
  }

  function handleBack(): void {
    const idx = STEP_ORDER.indexOf(activeStep);
    if (idx > 0) {
      const prevStep = STEP_ORDER[idx - 1];
      if (prevStep) {
        setErrorSummary(null);
        setActiveStep(prevStep);
      }
    }
  }

  function handleModeChange(nextMode: ScheduleMode): void {
    setMode(nextMode);
    invalidateResult();
    if (nextMode === 'coverage') {
      setOperations(
        dates.map((date) => ({ date, start: '00:00', end: '00:00', next: true, required: 1 })),
      );
    }
  }

  function addDate(): void {
    const candidate = newDateInput.trim();
    if (!candidate) {
      return;
    }
    if (dates.includes(candidate)) {
      setErrorSummary('Esta data já está selecionada.');
      return;
    }
    if (dates.length >= 7) {
      setErrorSummary('Selecione no máximo 7 datas.');
      return;
    }
    const nextDates = [...dates, candidate].sort((a, b) => a.localeCompare(b));
    setDates(nextDates);
    setShifts((prev) => [...prev, makeShiftDefault(allocId('s'), candidate, mode)]);
    if (mode === 'coverage') {
      setOperations((prev) => [
        ...prev,
        { date: candidate, start: '00:00', end: '00:00', next: true, required: 1 },
      ]);
    }
    setErrorSummary(null);
    invalidateResult();
  }

  function fillWeeklyDates(): void {
    try {
      const start = parseCivilDate(weeklyStartDate);
      const nextDates = Array.from({ length: 7 }, (_, i) => formatCivilDateIso(start + i));
      setDates(nextDates);
      setShifts(nextDates.map((d) => makeShiftDefault(allocId('s'), d, mode)));
      setMobileAvailDate(nextDates[0] ?? '');
      setErrorSummary(null);
      invalidateResult();
    } catch {
      setErrorSummary('Informe uma data inicial válida para a semana.');
    }
  }

  function removeDateConfirmed(targetDate: string): void {
    setDates((prev) => prev.filter((d) => d !== targetDate));
    setShifts((prev) => prev.filter((s) => s.date !== targetDate));
    setOperations((prev) => prev.filter((o) => o.date !== targetDate));
    setConfirmRemoveDate(null);
    invalidateResult();
  }

  function updateShift(id: string, patch: Partial<ScheduleShiftInput>): void {
    setShifts((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    invalidateResult();
  }

  function addShiftForDate(date: string): void {
    if (shifts.length >= 42) {
      setErrorSummary('Limite de 42 jornadas atingido.');
      return;
    }
    setShifts((prev) => [...prev, makeShiftDefault(allocId('s'), date, mode)]);
    invalidateResult();
  }

  function removeShift(id: string): void {
    setShifts((prev) => prev.filter((s) => s.id !== id));
    invalidateResult();
  }

  function suggestBlocksForDate(date: string): void {
    const op = operations.find((item) => item.date === date);
    if (!op) {
      return;
    }
    try {
      const suggested = suggestCoverageShifts(date, op, allocId('cov'));
      setShifts((prev) => [...prev.filter((s) => s.date !== date), ...suggested]);
      setErrorSummary(null);
      invalidateResult();
    } catch (err) {
      setErrorSummary(err instanceof Error ? err.message : 'Revise o horário de funcionamento.');
    }
  }

  function replicateShiftsFromDate(sourceDate: string): void {
    const template = shifts.filter((s) => s.date === sourceDate);
    if (template.length === 0) {
      return;
    }
    const replicated = dates.flatMap((date) =>
      date === sourceDate
        ? template
        : template.map((item) => ({
            ...item,
            id: allocId('s'),
            date,
          })),
    );
    setShifts(replicated);
    setConfirmReplicateDate(null);
    invalidateResult();
  }

  function addPerson(): void {
    const label = newPersonName.trim();
    if (!label) {
      setErrorSummary('Digite o nome da pessoa.');
      return;
    }
    if (people.length >= 20) {
      setErrorSummary('Limite de 20 pessoas atingido.');
      return;
    }
    setPeople((prev) => [...prev, { id: allocId('p'), label, availability: {} }]);
    setNewPersonName('');
    setErrorSummary(null);
    invalidateResult();
  }

  function removePerson(id: string): void {
    setPeople((prev) => prev.filter((p) => p.id !== id));
    invalidateResult();
  }

  function togglePersonDateAvailability(personId: string, date: string, available: boolean): void {
    setPeople((prev) =>
      prev.map((person) =>
        person.id === personId
          ? { ...person, availability: { ...person.availability, [date]: available } }
          : person,
      ),
    );
    invalidateResult();
  }

  function toggleColumnAvailability(date: string, available: boolean): void {
    setPeople((prev) =>
      prev.map((person) => ({
        ...person,
        availability: { ...person.availability, [date]: available },
      })),
    );
    invalidateResult();
  }

  function updateResultWithAssignments(nextAssignments: readonly ScheduleAssignment[]): void {
    try {
      const input = buildScheduleInput();
      const review = reviewSchedule(input, nextAssignments);
      setPreviousAssignments(generated?.assignments ?? null);
      setGenerated({
        assignments: nextAssignments,
        review,
        score: generated?.score ?? [],
        method: 'bounded-heuristic',
        limited: nextAssignments.length >= 140,
      });
      setManualError(null);
    } catch (err) {
      setManualError(err instanceof Error ? err.message : 'Não foi possível atualizar a escala.');
    }
  }

  function toggleLock(personId: string, shiftId: string): void {
    if (!generated) {
      return;
    }
    const next = generated.assignments.map((item) =>
      item.personId === personId && item.shiftId === shiftId
        ? { ...item, fixed: !item.fixed }
        : item,
    );
    updateResultWithAssignments(next);
  }

  function removeAssignment(personId: string, shiftId: string): void {
    if (!generated) {
      return;
    }
    const next = generated.assignments.filter(
      (item) => !(item.personId === personId && item.shiftId === shiftId),
    );
    updateResultWithAssignments(next);
  }

  function addManualAssignment(): void {
    if (!generated) {
      return;
    }
    try {
      const input = buildScheduleInput();
      const next = addScheduleAssignment(
        input,
        generated.assignments,
        manualPersonId,
        manualShiftId,
        null,
        true,
      );
      updateResultWithAssignments(next);
    } catch (err) {
      setManualError(err instanceof Error ? err.message : 'Não foi possível incluir a pessoa.');
    }
  }

  function sendToCapacity(): void {
    if (!generated) {
      return;
    }
    saveScheduleHoursHandoff({
      plannedMinutes: generated.review.totalMinutes,
      assignedPeople: generated.review.assignedPeople,
      sourceLabel: 'Planejador de escalas',
    });
    window.location.assign('/calculadora-de-capacidade');
  }

  const wizardSteps: readonly WizardStepDefinition[] = STEP_ORDER.map((id) => ({
    id,
    label: STEP_META[id].label,
    title: STEP_META[id].title,
    description: STEP_META[id].description,
    status: id === activeStep ? 'current' : completedSteps.includes(id) ? 'completed' : 'upcoming',
  }));

  const normalizedForDisplay = useMemo(() => {
    try {
      return normalizeScheduleInput(buildScheduleInput());
    } catch {
      return null;
    }
  }, [
    mode,
    dates,
    shifts,
    operations,
    dedupedPeople,
    rotation,
    pattern,
    cycleWork,
    cycleOff,
    cycleAnchor,
    multiSameDay,
    intraGapMin,
    maxDayHours,
    maxWeekHours,
    restHours,
  ]);

  const sortedScheduleDates = useMemo(() => {
    if (!normalizedForDisplay) {
      return [] as string[];
    }
    return [...normalizedForDisplay.dates].sort((a, b) => a.localeCompare(b));
  }, [normalizedForDisplay]);

  function formatShortDatePtBr(iso: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!match) {
      return formatCivilDatePtBr(iso);
    }
    return `${match[3]}/${match[2]}`;
  }

  const personSummary = useMemo(() => {
    if (!generated || !normalizedForDisplay) {
      return [] as Array<{
        readonly personId: string;
        readonly label: string;
        readonly datesText: string;
        readonly shiftCount: number;
        readonly totalMinutes: number;
        readonly detailsText: string;
        readonly byDate: Record<string, string>;
      }>;
    }
    const map = new Map<
      string,
      {
        label: string;
        dates: Set<string>;
        details: string[];
        byDateLists: Record<string, string[]>;
        shiftCount: number;
        totalMinutes: number;
      }
    >();
    for (const item of generated.assignments) {
      const shift = normalizedForDisplay.byShiftId.get(item.shiftId);
      const person = normalizedForDisplay.byPersonId.get(item.personId);
      const label = person?.label ?? item.personId;
      const net = shift ? calculateShiftNetMinutes(shift, item.pause) : 0;
      const current = map.get(item.personId) ?? {
        label,
        dates: new Set<string>(),
        details: [],
        byDateLists: {},
        shiftCount: 0,
        totalMinutes: 0,
      };
      if (shift) {
        const dLabel = formatCivilDatePtBr(shift.date);
        const shiftLabel = `${shift.start} às ${shift.end}${shift.next ? ' (+1d)' : ''}`;
        current.dates.add(dLabel);
        current.details.push(`${dLabel} (${shiftLabel})`);
        const dateList = current.byDateLists[shift.date] ?? [];
        dateList.push(shiftLabel);
        current.byDateLists[shift.date] = dateList;
      }
      current.shiftCount += 1;
      current.totalMinutes += net;
      map.set(item.personId, current);
    }
    return Array.from(map.entries())
      .map(([personId, info]) => {
        const byDate: Record<string, string> = {};
        for (const d of sortedScheduleDates) {
          byDate[d] = (info.byDateLists[d] ?? []).join(' / ');
        }
        return {
          personId,
          label: info.label,
          datesText: Array.from(info.dates).join(', '),
          shiftCount: info.shiftCount,
          totalMinutes: info.totalMinutes,
          detailsText: info.details.join(' · '),
          byDate,
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR', { numeric: true }));
  }, [generated, normalizedForDisplay, sortedScheduleDates]);

  const normalizedResultSearch = resultSearch
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

  const assignedCountLabel = generated
    ? `${generated.review.assignedPeople} ${generated.review.assignedPeople === 1 ? 'pessoa escalada' : 'pessoas escaladas'}`
    : '';

  const exportSnapshot: ToolExportSnapshot | null = generated
    ? {
        toolId: 'escalas',
        toolPath: '/planejador-de-escalas',
        title: 'Planejador de escalas de trabalho',
        modeLabel:
          mode === 'special'
            ? 'Datas especiais'
            : mode === 'weekly'
              ? 'Semana de trabalho'
              : 'Cobertura por turnos',
        primaryLabel: 'Total de horas líquidas',
        primaryValue: formatMinutes(generated.review.totalMinutes),
        context: `${assignedCountLabel}. Sugestão operacional de planejamento; confira acordos e regras internas antes de publicar.`,
        premises: [
          'Sugestão de planejamento operacional. Não substitui conferência trabalhista ou acordo coletivo.',
          'Os nomes ficam apenas neste navegador, salvo se você gerar um link para compartilhar no WhatsApp.',
        ],
        facts: [
          { label: 'Pessoas escaladas', value: String(generated.review.assignedPeople) },
          { label: 'Vagas não preenchidas', value: String(generated.review.missingSlots) },
          { label: 'Déficit de cobertura', value: formatMinutes(generated.review.deficitMinutes) },
        ],
        tableHeaders: ['Data', 'Jornada', 'Pessoa', 'Fixada', 'Horas líquidas'],
        tableRows: generated.assignments.map((item) => {
          const shift = normalizedForDisplay?.byShiftId.get(item.shiftId);
          const person = normalizedForDisplay?.byPersonId.get(item.personId);
          const net = shift ? calculateShiftNetMinutes(shift, item.pause) : 0;
          return [
            shift ? formatCivilDatePtBr(shift.date) : '',
            shift ? `${shift.start} às ${shift.end}${shift.next ? ' (+1d)' : ''}` : item.shiftId,
            person?.label ?? item.personId,
            item.fixed ? 'Sim' : 'Não',
            formatMinutes(net),
          ];
        }),
        ...(personSummary.length > 0 && sortedScheduleDates.length > 0
          ? {
              secondaryTable: {
                title: 'Matriz por pessoa',
                headers: [
                  'Pessoa',
                  ...sortedScheduleDates.map((d) => formatShortDatePtBr(d)),
                  'Total de horas',
                ],
                rows: personSummary.map((row) => [
                  row.label,
                  ...sortedScheduleDates.map((d) => row.byDate[d] || 'Folga'),
                  formatMinutes(row.totalMinutes),
                ]),
              },
            }
          : {}),
        ruleVersion: RULE_VERSION,
        generatedAtIso: new Date().toISOString(),
      }
    : null;

  return (
    <WizardShell
      brandLabel="tic"
      exitHref="/"
      exitLabel="Sair"
      steps={wizardSteps}
      activeStepId={activeStep}
      onSelectStep={(stepId) => {
        if (STEP_ORDER.includes(stepId as StepId)) {
          setErrorSummary(null);
          setActiveStep(stepId as StepId);
        }
      }}
      {...(activeStep !== 'tipo' ? { onBack: handleBack } : {})}
      primaryLabel={
        activeStep === 'regras'
          ? 'Gerar escala'
          : activeStep === 'resultado'
            ? 'Recalcular preservando fixados'
            : 'Continuar'
      }
      onPrimary={validateAndAdvance}
      errorSummary={errorSummary}
      secondaryFooterAction={
        activeStep === 'resultado' && previousAssignments ? (
          <Button
            content="text"
            variant="tertiary"
            label="Desfazer ajuste"
            onClick={() => {
              updateResultWithAssignments(previousAssignments);
              setPreviousAssignments(null);
            }}
          />
        ) : undefined
      }
    >
      {activeStep === 'tipo' ? (
        <div className="tic-form-grid">
          {handoff ? (
            <section className="tic-handoff-banner" aria-label="Referência de capacidade recebida">
              <p className="tic-handoff-banner__text">
                Referência trazida de <strong>{handoff.sourceLabel}</strong>:{' '}
                <strong>{formatMinutes(handoff.needMinutes)}</strong> necessárias e{' '}
                <strong>{formatMinutes(handoff.offerMinutes)}</strong> disponíveis.
              </p>
              <div className="tic-handoff-banner__actions">
                <Button
                  content="text"
                  variant="secondary"
                  label="Dispensar"
                  onClick={() => {
                    clearCapacityHandoff();
                    setHandoff(null);
                  }}
                />
              </div>
            </section>
          ) : null}

          <fieldset className="sat-choice-grid">
            <legend className="tic-field__label">Formato da escala</legend>
            {(
              [
                [
                  'special',
                  'Datas especiais',
                  'Feriados, vésperas ou eventos pontuais com rodízio ou exclusividade.',
                ],
                [
                  'weekly',
                  'Semana de trabalho',
                  'Até 7 dias contínuos com modelos como 5x2, 12x36, 4x2 ou 2x2.',
                ],
                [
                  'coverage',
                  'Cobertura por turnos',
                  'Janela de funcionamento (inclusive 24h) com pessoas simultâneas.',
                ],
              ] as const
            ).map(([value, title, desc]) => (
              <label
                key={value}
                className={
                  mode === value ? 'sat-choice-card sat-choice-card--active' : 'sat-choice-card'
                }
              >
                <input
                  type="radio"
                  name="schedule-mode"
                  value={value}
                  checked={mode === value}
                  onChange={() => handleModeChange(value)}
                />
                <span>
                  <strong>{title}</strong>
                  <span className="tic-premise">{desc}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <div className="tic-actions-row" role="group" aria-label="Exemplos explícitos">
            <Button
              content="text"
              variant="secondary"
              label="Exemplo: 16 pessoas em 2 datas"
              onClick={() => loadExampleAndGenerate(makeSpecial16Example())}
            />
            <Button
              content="text"
              variant="secondary"
              label="Exemplo: Cobertura 24h"
              onClick={() => loadExampleAndGenerate(makeCoverage24hExample())}
            />
            <Button
              content="text"
              variant="secondary"
              label="Exemplo: Semana 5x2"
              onClick={() => loadExampleAndGenerate(makeWeekly5x2Example())}
            />
          </div>
        </div>
      ) : null}

      {activeStep === 'datas' ? (
        <div className="tic-form-grid">
          {mode === 'weekly' ? (
            <div className="tic-inline-row">
              <Field
                id="sch-week-start"
                label="Início da semana"
                type="date"
                value={weeklyStartDate}
                onChange={(e) => setWeeklyStartDate(e.target.value)}
              />
              <Button
                content="text"
                variant="secondary"
                label="Preencher 7 dias"
                onClick={fillWeeklyDates}
              />
            </div>
          ) : null}

          <div className="tic-inline-row">
            <Field
              id="sch-new-date"
              label="Adicionar data"
              type="date"
              value={newDateInput}
              onChange={(e) => setNewDateInput(e.target.value)}
            />
            <Button content="text" variant="secondary" label="Incluir data" onClick={addDate} />
          </div>

          <ul className="sat-list" aria-label="Datas selecionadas">
            {dates.map((date) => {
              const op = operations.find((item) => item.date === date);
              const shiftCount = shifts.filter((s) => s.date === date).length;
              return (
                <li key={date} className="sat-list__item">
                  <div className="sat-list__head">
                    <strong>{formatCivilDatePtBr(date)}</strong>
                    <span className="tic-premise">
                      {shiftCount} {shiftCount === 1 ? 'jornada' : 'jornadas'}
                    </span>
                    {dates.length > 1 ? (
                      confirmRemoveDate === date ? (
                        <div className="tic-actions-row">
                          <Button
                            content="text"
                            variant="danger"
                            label="Confirmar remoção"
                            onClick={() => removeDateConfirmed(date)}
                          />
                          <Button
                            content="text"
                            variant="tertiary"
                            label="Cancelar"
                            onClick={() => setConfirmRemoveDate(null)}
                          />
                        </div>
                      ) : (
                        <Button
                          content="icon"
                          variant="secondary"
                          icon="Trash2"
                          accessibleName={`Remover data ${formatCivilDatePtBr(date)}`}
                          onClick={() =>
                            shiftCount > 0 ? setConfirmRemoveDate(date) : removeDateConfirmed(date)
                          }
                        />
                      )
                    ) : null}
                  </div>

                  {mode === 'coverage' && op ? (
                    <div className="tic-field-triple">
                      <Field
                        id={`op-start-${date}`}
                        label="Abertura"
                        type="text"
                        inputMode="numeric"
                        value={op.start}
                        onChange={(e) => {
                          setOperations((prev) =>
                            prev.map((item) =>
                              item.date === date ? { ...item, start: e.target.value } : item,
                            ),
                          );
                          invalidateResult();
                        }}
                      />
                      <Field
                        id={`op-end-${date}`}
                        label="Fechamento"
                        type="text"
                        inputMode="numeric"
                        value={op.end}
                        onChange={(e) => {
                          setOperations((prev) =>
                            prev.map((item) =>
                              item.date === date ? { ...item, end: e.target.value } : item,
                            ),
                          );
                          invalidateResult();
                        }}
                      />
                      <Field
                        id={`op-req-${date}`}
                        label="Pessoas ao mesmo tempo"
                        type="text"
                        inputMode="numeric"
                        value={String(op.required)}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          setOperations((prev) =>
                            prev.map((item) =>
                              item.date === date
                                ? { ...item, required: Number.isInteger(parsed) ? parsed : 0 }
                                : item,
                            ),
                          );
                          invalidateResult();
                        }}
                      />
                      <label className="tic-check">
                        <input
                          type="checkbox"
                          checked={Boolean(op.next)}
                          onChange={(e) => {
                            setOperations((prev) =>
                              prev.map((item) =>
                                item.date === date ? { ...item, next: e.target.checked } : item,
                              ),
                            );
                            invalidateResult();
                          }}
                        />
                        Fecha no dia seguinte
                      </label>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {activeStep === 'jornadas' ? (
        <div className="tic-form-grid">
          {dates.map((date) => {
            const dateShifts = shifts.filter((s) => s.date === date);
            return (
              <section key={date} className="sat-date-block" aria-label={`Jornadas de ${date}`}>
                <div className="sat-list__head">
                  <h2 className="tic-h3">{formatCivilDatePtBr(date)}</h2>
                  <div className="tic-actions-row">
                    {mode === 'coverage' ? (
                      <Button
                        content="text"
                        variant="tertiary"
                        label="Sugerir blocos de até 8h"
                        onClick={() => suggestBlocksForDate(date)}
                      />
                    ) : null}
                    {dates.length > 1 ? (
                      confirmReplicateDate === date ? (
                        <>
                          <Button
                            content="text"
                            variant="secondary"
                            label="Confirmar cópia"
                            onClick={() => replicateShiftsFromDate(date)}
                          />
                          <Button
                            content="text"
                            variant="tertiary"
                            label="Cancelar"
                            onClick={() => setConfirmReplicateDate(null)}
                          />
                        </>
                      ) : (
                        <Button
                          content="text"
                          variant="tertiary"
                          label="Replicar para outras datas"
                          onClick={() => setConfirmReplicateDate(date)}
                        />
                      )
                    ) : null}
                    <Button
                      content="text"
                      variant="secondary"
                      label="Adicionar jornada"
                      onClick={() => addShiftForDate(date)}
                    />
                  </div>
                </div>

                {dateShifts.map((shift, idx) => (
                  <div key={shift.id} className="sat-shift-card">
                    <div className="sat-list__head">
                      <strong>Jornada {idx + 1}</strong>
                      {dateShifts.length > 1 ? (
                        <Button
                          content="icon"
                          variant="secondary"
                          icon="X"
                          accessibleName={`Remover jornada ${idx + 1} de ${formatCivilDatePtBr(date)}`}
                          onClick={() => removeShift(shift.id)}
                        />
                      ) : null}
                    </div>

                    <div className="tic-field-triple">
                      <Field
                        id={`sh-start-${shift.id}`}
                        label="Entrada"
                        type="text"
                        inputMode="numeric"
                        value={shift.start}
                        onChange={(e) => updateShift(shift.id, { start: e.target.value })}
                      />
                      <Field
                        id={`sh-end-${shift.id}`}
                        label="Saída"
                        type="text"
                        inputMode="numeric"
                        value={shift.end}
                        onChange={(e) => updateShift(shift.id, { end: e.target.value })}
                      />
                      <Field
                        id={`sh-count-${shift.id}`}
                        label="Pessoas (opcional)"
                        type="text"
                        inputMode="numeric"
                        placeholder="Automático"
                        value={shift.count === null ? '' : String(shift.count)}
                        onChange={(e) => {
                          const raw = e.target.value.trim();
                          updateShift(shift.id, {
                            count: raw === '' ? null : Number(raw),
                          });
                        }}
                      />
                    </div>

                    <div className="tic-actions-row">
                      <label className="tic-check">
                        <input
                          type="checkbox"
                          checked={Boolean(shift.next)}
                          onChange={(e) => updateShift(shift.id, { next: e.target.checked })}
                        />
                        Termina no dia seguinte
                      </label>
                      <label className="tic-check">
                        <input
                          type="checkbox"
                          checked={shift.pause}
                          onChange={(e) => updateShift(shift.id, { pause: e.target.checked })}
                        />
                        Descontar pausa
                      </label>
                    </div>

                    {shift.pause ? (
                      <div className="tic-form-grid">
                        {mode === 'coverage' ? (
                          <div className="tic-field">
                            <label className="tic-field__label" htmlFor={`sh-pm-${shift.id}`}>
                              Tipo de pausa
                            </label>
                            <select
                              id={`sh-pm-${shift.id}`}
                              className="tic-select"
                              value={shift.pauseMode ?? 'auto'}
                              onChange={(e) =>
                                updateShift(shift.id, {
                                  pauseMode: (e.target.value === 'fixed'
                                    ? 'fixed'
                                    : 'auto') as PauseMode,
                                })
                              }
                            >
                              <option value="auto">Flexível em uma janela</option>
                              <option value="fixed">Horário fixo</option>
                            </select>
                          </div>
                        ) : null}

                        {shift.pauseMode === 'auto' && mode === 'coverage' ? (
                          <div className="tic-field-triple">
                            <Field
                              id={`sh-pmin-${shift.id}`}
                              label="Duração"
                              unit="min"
                              type="text"
                              inputMode="numeric"
                              value={String(shift.pauseMinutes ?? 60)}
                              onChange={(e) =>
                                updateShift(shift.id, { pauseMinutes: Number(e.target.value) })
                              }
                            />
                            <Field
                              id={`sh-pfrom-${shift.id}`}
                              label="Janela início"
                              type="text"
                              inputMode="numeric"
                              value={shift.pauseFrom ?? ''}
                              onChange={(e) => updateShift(shift.id, { pauseFrom: e.target.value })}
                            />
                            <Field
                              id={`sh-pto-${shift.id}`}
                              label="Janela fim"
                              type="text"
                              inputMode="numeric"
                              value={shift.pauseTo ?? ''}
                              onChange={(e) => updateShift(shift.id, { pauseTo: e.target.value })}
                            />
                          </div>
                        ) : (
                          <div className="tic-field-pair">
                            <Field
                              id={`sh-ps-${shift.id}`}
                              label="Início da pausa"
                              type="text"
                              inputMode="numeric"
                              value={shift.pauseStart ?? ''}
                              onChange={(e) =>
                                updateShift(shift.id, { pauseStart: e.target.value })
                              }
                            />
                            <Field
                              id={`sh-pe-${shift.id}`}
                              label="Retorno da pausa"
                              type="text"
                              inputMode="numeric"
                              value={shift.pauseEnd ?? ''}
                              onChange={(e) => updateShift(shift.id, { pauseEnd: e.target.value })}
                            />
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                ))}
              </section>
            );
          })}
        </div>
      ) : null}

      {activeStep === 'equipe' ? (
        <div className="tic-form-grid">
          <div className="tic-inline-row">
            <Field
              id="sch-person-name"
              label="Nome da pessoa"
              placeholder="Ex.: Ana"
              value={newPersonName}
              onChange={(e) => setNewPersonName(e.target.value)}
            />
            <Button
              content="text"
              variant="secondary"
              label="Adicionar pessoa"
              onClick={addPerson}
            />
          </div>

          <p className="tic-premise">
            {dedupedPeople.length} de 20 pessoas. Disponibilidade inicial assumida como marcada;
            desmarque quem não puder trabalhar.
          </p>

          {dedupedPeople.length > 0 ? (
            <>
              <div className="sat-mobile-date-pick">
                <div className="tic-field">
                  <label className="tic-field__label" htmlFor="sch-mobile-date">
                    Ver disponibilidade de
                  </label>
                  <select
                    id="sch-mobile-date"
                    className="tic-select"
                    value={mobileAvailDate}
                    onChange={(e) => setMobileAvailDate(e.target.value)}
                  >
                    {dates.map((d) => (
                      <option key={d} value={d}>
                        {formatCivilDatePtBr(d)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="tic-table-wrap">
                <table className="tic-table sat-avail-table">
                  <thead>
                    <tr>
                      <th>Pessoa</th>
                      {dates.map((date) => {
                        const availableCount = dedupedPeople.filter(
                          (p) => p.availability?.[date] !== false,
                        ).length;
                        const allChecked = availableCount === dedupedPeople.length;
                        const someChecked = availableCount > 0 && !allChecked;
                        return (
                          <th
                            key={date}
                            className={
                              date === mobileAvailDate ? 'sat-col-mobile-active' : 'sat-col-desktop'
                            }
                          >
                            <label className="sat-col-head">
                              <ColumnCheckbox
                                checked={allChecked}
                                indeterminate={someChecked}
                                label={`Marcar todos em ${formatCivilDatePtBr(date)}`}
                                onChange={(checked) => toggleColumnAvailability(date, checked)}
                              />
                              <span>{formatCivilDatePtBr(date).slice(0, 5)}</span>
                            </label>
                          </th>
                        );
                      })}
                      <th>Remover</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dedupedPeople.map((person) => (
                      <tr key={person.id}>
                        <td>{person.label}</td>
                        {dates.map((date) => (
                          <td
                            key={date}
                            className={
                              date === mobileAvailDate ? 'sat-col-mobile-active' : 'sat-col-desktop'
                            }
                          >
                            <input
                              type="checkbox"
                              checked={person.availability?.[date] !== false}
                              aria-label={`${person.label} disponível em ${formatCivilDatePtBr(date)}`}
                              onChange={(e) =>
                                togglePersonDateAvailability(person.id, date, e.target.checked)
                              }
                            />
                          </td>
                        ))}
                        <td>
                          <Button
                            content="icon"
                            variant="secondary"
                            icon="Trash2"
                            accessibleName={`Remover ${person.label}`}
                            onClick={() => removePerson(person.id)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </div>
      ) : null}

      {activeStep === 'regras' ? (
        <div className="tic-form-grid">
          {mode === 'special' ? (
            <div className="tic-field">
              <label className="tic-field__label" htmlFor="sch-rotation">
                Repetição entre datas especiais
              </label>
              <select
                id="sch-rotation"
                className="tic-select"
                value={rotation}
                onChange={(e) => {
                  const v = e.target.value;
                  setRotation(v === 'exclusive' || v === 'repeat' ? v : 'alternate');
                  invalidateResult();
                }}
              >
                <option value="alternate">Alternar datas seguidas</option>
                <option value="exclusive">Apenas uma data por pessoa</option>
                <option value="repeat">Permitir repetir</option>
              </select>
            </div>
          ) : (
            <>
              <div className="tic-field">
                <label className="tic-field__label" htmlFor="sch-pattern">
                  Modelo de ciclo
                </label>
                <select
                  id="sch-pattern"
                  className="tic-select"
                  value={pattern}
                  onChange={(e) => {
                    const v = e.target.value as SchedulePattern;
                    setPattern(v);
                    if (v === '12x36') {
                      setRestHours('36');
                    }
                    if (v === '4x2') {
                      setCycleWork('4');
                      setCycleOff('2');
                    }
                    if (v === '2x2') {
                      setCycleWork('2');
                      setCycleOff('2');
                    }
                    invalidateResult();
                  }}
                >
                  <option value="none">Livre</option>
                  <option value="5x2">5x2</option>
                  <option value="12x36">12x36 (12h turno, 36h descanso)</option>
                  <option value="4x2">4x2</option>
                  <option value="2x2">2x2</option>
                  <option value="custom">Personalizado</option>
                </select>
              </div>
              {['4x2', '2x2', 'custom'].includes(pattern) ? (
                <div className="tic-field-triple">
                  <Field
                    id="sch-cw"
                    label="Dias de trabalho"
                    type="text"
                    inputMode="numeric"
                    value={cycleWork}
                    onChange={(e) => setCycleWork(e.target.value)}
                  />
                  <Field
                    id="sch-co"
                    label="Dias de descanso"
                    type="text"
                    inputMode="numeric"
                    value={cycleOff}
                    onChange={(e) => setCycleOff(e.target.value)}
                  />
                  <Field
                    id="sch-anchor"
                    label="Início do ciclo"
                    type="date"
                    value={cycleAnchor}
                    onChange={(e) => setCycleAnchor(e.target.value)}
                  />
                </div>
              ) : null}
            </>
          )}

          <div className="tic-field-triple">
            <Field
              id="sch-max-day"
              label="Limite diário"
              unit="h"
              type="text"
              inputMode="numeric"
              value={maxDayHours}
              onChange={(e) => setMaxDayHours(e.target.value)}
            />
            <Field
              id="sch-max-week"
              label="Limite semanal"
              unit="h"
              type="text"
              inputMode="numeric"
              value={maxWeekHours}
              onChange={(e) => setMaxWeekHours(e.target.value)}
            />
            <Field
              id="sch-rest"
              label="Descanso entre dias"
              unit="h"
              type="text"
              inputMode="numeric"
              value={restHours}
              onChange={(e) => setRestHours(e.target.value)}
            />
          </div>

          <label className="tic-check">
            <input
              type="checkbox"
              checked={multiSameDay}
              onChange={(e) => setMultiSameDay(e.target.checked)}
            />
            Permitir mais de uma jornada na mesma data
          </label>

          {multiSameDay ? (
            <Field
              id="sch-intragap"
              label="Intervalo mínimo entre jornadas no mesmo dia"
              unit="min"
              type="text"
              inputMode="numeric"
              value={intraGapMin}
              onChange={(e) => setIntraGapMin(e.target.value)}
            />
          ) : null}
        </div>
      ) : null}

      {activeStep === 'resultado' && generated ? (
        <div className="tic-form-grid">
          <ResultSummary
            label="Total de horas líquidas"
            value={formatMinutes(generated.review.totalMinutes)}
            context={`${assignedCountLabel}. Sugestão operacional de planejamento; confira acordos e regras internas antes de publicar.`}
            facts={[
              { label: 'Pessoas escaladas', value: String(generated.review.assignedPeople) },
              {
                label: 'Não atribuídas',
                value: String(generated.review.unassignedPersonIds.length),
              },
              { label: 'Vagas faltantes', value: String(generated.review.missingSlots) },
              ...(mode === 'coverage'
                ? [
                    {
                      label: 'Déficit de cobertura',
                      value: formatMinutes(generated.review.deficitMinutes),
                    },
                  ]
                : []),
            ]}
            actions={
              exportSnapshot ? (
                <>
                  <ExportPanel snapshot={exportSnapshot} handlers={hoursExportHandlers} />
                  <div className="tic-actions-row">
                    <Button
                      content="text"
                      variant="tertiary"
                      label="Levar total para Capacidade"
                      onClick={sendToCapacity}
                    />
                  </div>
                </>
              ) : undefined
            }
          />
          <SaveActivityControl
            toolId="escalas"
            ruleVersion={RULE_VERSION}
            defaultTitle={`Escala: ${formatMinutes(generated.review.totalMinutes)}`}
            privacyNote="Atenção: ao salvar na sua conta, guardamos apenas o resumo numérico abaixo (sem nomes de pessoas em localStorage)."
            snapshot={{
              mode,
              summary: `${formatMinutes(generated.review.totalMinutes)} · ${generated.review.assignedPeople} pessoas · ${generated.review.missingSlots} vagas faltantes`,
              totalMinutes: generated.review.totalMinutes,
              assignedPeople: generated.review.assignedPeople,
              missingSlots: generated.review.missingSlots,
            }}
          />
          <ToolRatingWidget
            toolId="escalas"
            resultEventId={`escalas-${mode}-${generated.review.totalMinutes}-${generated.review.assignedPeople}`}
          />

          <div className="sat-result-toolbar">
            <div
              className="tic-segmented"
              role="group"
              aria-label="Formato de visualização da escala"
            >
              <button
                type="button"
                className="tic-segmented__item"
                aria-pressed={resultView === 'date'}
                onClick={() => setResultView('date')}
              >
                Por data
              </button>
              <button
                type="button"
                className="tic-segmented__item"
                aria-pressed={resultView === 'person'}
                onClick={() => setResultView('person')}
              >
                Por pessoa (tabela)
              </button>
            </div>
            <Field
              id="sch-result-search"
              label="Encontrar pessoa"
              type="search"
              placeholder="Digite o nome"
              value={resultSearch}
              onChange={(e) => setResultSearch(e.target.value)}
            />
          </div>

          {resultView === 'person' ? (
            <section className="sat-date-block" aria-label="Matriz por pessoa">
              <h2 className="tic-h3">Matriz por pessoa</h2>
              <div className="tic-table-wrap">
                <table className="tic-table sat-person-table">
                  <thead>
                    <tr>
                      <th>Pessoa</th>
                      {sortedScheduleDates.map((d) => (
                        <th key={d}>{formatShortDatePtBr(d)}</th>
                      ))}
                      <th className="sat-col-num">Total de horas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {personSummary
                      .filter(
                        (row) =>
                          normalizedResultSearch === '' ||
                          `${row.label} ${row.detailsText}`
                            .normalize('NFD')
                            .replace(/[\u0300-\u036f]/g, '')
                            .toLowerCase()
                            .includes(normalizedResultSearch),
                      )
                      .map((row) => (
                        <tr key={row.personId}>
                          <td data-label="Pessoa">
                            <strong>{row.label}</strong>
                          </td>
                          {sortedScheduleDates.map((d) => {
                            const cellText = row.byDate[d] ?? '';
                            return (
                              <td
                                key={d}
                                data-label={formatShortDatePtBr(d)}
                                className={cellText ? undefined : 'sat-cell-off'}
                              >
                                {cellText || 'Folga'}
                              </td>
                            );
                          })}
                          <td data-label="Total de horas" className="sat-col-num">
                            <strong>{formatMinutes(row.totalMinutes)}</strong>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : (
            <div className="tic-form-grid" aria-label="Atribuições por data e jornada">
              {dates.map((date) => {
                const dateShifts = (normalizedForDisplay?.shifts ?? []).filter(
                  (s) => s.date === date,
                );
                return (
                  <section key={date} className="sat-date-block">
                    <h2 className="tic-h3">{formatCivilDatePtBr(date)}</h2>
                    {dateShifts.map((shift) => {
                      const assigned = generated.assignments
                        .filter((a) => a.shiftId === shift.id)
                        .filter((a) => {
                          if (normalizedResultSearch === '') return true;
                          const label =
                            normalizedForDisplay?.byPersonId.get(a.personId)?.label ?? a.personId;
                          return label
                            .normalize('NFD')
                            .replace(/[\u0300-\u036f]/g, '')
                            .toLowerCase()
                            .includes(normalizedResultSearch);
                        });
                      return (
                        <div key={shift.id} className="sat-shift-card">
                          <div className="sat-list__head">
                            <strong>
                              {shift.start} às {shift.end}
                              {shift.next ? ' (+1 dia)' : ''}
                            </strong>
                            <span className="tic-premise">
                              {assigned.length}
                              {shift.count !== null ? ` / ${shift.count}` : ''} pessoas
                            </span>
                          </div>
                          {assigned.length === 0 ? (
                            <p className="tic-premise">
                              {normalizedResultSearch
                                ? 'Nenhuma pessoa corresponde à busca nesta jornada.'
                                : 'Nenhuma pessoa alocada nesta jornada.'}
                            </p>
                          ) : (
                            <ul className="sat-assign-list">
                              {assigned.map((item) => {
                                const person = normalizedForDisplay?.byPersonId.get(item.personId);
                                const label = person?.label ?? item.personId;
                                return (
                                  <li
                                    key={`${item.personId}-${item.shiftId}`}
                                    className="sat-assign-item"
                                  >
                                    <span>
                                      {label} ·{' '}
                                      {formatMinutes(calculateShiftNetMinutes(shift, item.pause))}
                                      {item.fixed ? ' (fixada)' : ''}
                                    </span>
                                    <div className="tic-actions-row">
                                      <Button
                                        content="icon"
                                        variant="secondary"
                                        icon={item.fixed ? 'Unlock' : 'Lock'}
                                        accessibleName={
                                          item.fixed
                                            ? `Desafixar ${label} de ${shift.start}`
                                            : `Fixar ${label} em ${shift.start}`
                                        }
                                        onClick={() => toggleLock(item.personId, item.shiftId)}
                                      />
                                      <Button
                                        content="icon"
                                        variant="secondary"
                                        icon="Trash2"
                                        accessibleName={`Remover ${label} de ${shift.start}`}
                                        onClick={() =>
                                          removeAssignment(item.personId, item.shiftId)
                                        }
                                      />
                                    </div>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </section>
                );
              })}
            </div>
          )}

          {mode === 'coverage' && generated.review.coverage.length > 0 ? (
            <section className="sat-date-block" aria-label="Cobertura por faixa de horário">
              <h2 className="tic-h3">Cobertura por faixa de horário</h2>
              <div className="tic-table-wrap">
                <table className="tic-table">
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Faixa</th>
                      <th>Presentes</th>
                      <th>Exigidas</th>
                      <th>Falta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {generated.review.coverage.flatMap((cov) =>
                      cov.rows.map((seg, idx) => (
                        <tr key={`${cov.date}-${idx}`}>
                          <td>{formatCivilDatePtBr(cov.date)}</td>
                          <td>
                            {formatMinuteOfDay(seg.a)} às {formatMinuteOfDay(seg.b)}
                          </td>
                          <td>{seg.n}</td>
                          <td>{seg.required}</td>
                          <td>{seg.lack}</td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          <section className="sat-shift-card" aria-label="Adicionar atribuição manual">
            <h2 className="tic-h3">Adicionar pessoa em uma jornada</h2>
            <div className="tic-field-pair">
              <div className="tic-field">
                <label className="tic-field__label" htmlFor="man-person">
                  Pessoa
                </label>
                <select
                  id="man-person"
                  className="tic-select"
                  value={manualPersonId}
                  onChange={(e) => setManualPersonId(e.target.value)}
                >
                  <option value="">Selecione</option>
                  {dedupedPeople.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="tic-field">
                <label className="tic-field__label" htmlFor="man-shift">
                  Jornada
                </label>
                <select
                  id="man-shift"
                  className="tic-select"
                  value={manualShiftId}
                  onChange={(e) => setManualShiftId(e.target.value)}
                >
                  <option value="">Selecione</option>
                  {(normalizedForDisplay?.shifts ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {formatCivilDatePtBr(s.date)} · {s.start} às {s.end}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <Button
                content="text"
                variant="secondary"
                label="Incluir e fixar"
                onClick={addManualAssignment}
              />
            </div>
            {manualError ? (
              <p className="tic-field__error" role="alert">
                {manualError}
              </p>
            ) : null}
          </section>
        </div>
      ) : null}
    </WizardShell>
  );
}
