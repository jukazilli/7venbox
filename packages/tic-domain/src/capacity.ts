import { DomainError } from './errors.ts';

export const MAX_CAPACITY_MINUTES = 6_000_000;
export const MAX_GROUP_PEOPLE = 1_000;
export const MAX_PERSON_WEEK_MINUTES = 10_080;

export interface GroupAvailabilityInput {
  readonly people: number;
  readonly hoursPerPersonMinutes: number;
  readonly absenceMinutes: number;
  readonly overheadPercent?: number;
}

export interface GroupAvailabilityResult {
  readonly nominalMinutes: number;
  readonly absenceMinutes: number;
  readonly afterAbsenceMinutes: number;
  readonly overheadPercent: number;
  readonly overheadMinutes: number;
  readonly effectiveMinutes: number;
}

export interface CapacityInput {
  readonly needMinutes: number;
  readonly offerMinutes: number;
}

export interface CapacityResult {
  readonly needMinutes: number;
  readonly offerMinutes: number;
  readonly balanceMinutes: number;
  readonly deficitMinutes: number;
  readonly surplusMinutes: number;
  readonly utilizationPercent: number | null;
}

export interface CompareCapacityInput {
  readonly needMinutes: number;
  readonly scenarioAOfferMinutes: number;
  readonly scenarioBOfferMinutes: number;
}

export interface CompareCapacityResult {
  readonly scenarioA: CapacityResult;
  readonly scenarioB: CapacityResult;
  readonly deltaBvsAMinutes: number;
}

function assertIntInRange(value: number, min: number, max: number, label: string): void {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new DomainError('INVALID_CAPACITY_INPUT', `${label} deve estar entre ${min} e ${max}.`);
  }
}

/**
 * Computes nominal, after-absence, overhead reserve and net effective team availability (T10/B05).
 * Overhead is rounded up to the nearest integer minute so available capacity is never overstated.
 */
export function calculateGroupAvailability({
  people,
  hoursPerPersonMinutes,
  absenceMinutes,
  overheadPercent = 0,
}: GroupAvailabilityInput): GroupAvailabilityResult {
  assertIntInRange(people, 0, MAX_GROUP_PEOPLE, 'Pessoas');
  assertIntInRange(hoursPerPersonMinutes, 0, MAX_PERSON_WEEK_MINUTES, 'Horas por pessoa');
  assertIntInRange(absenceMinutes, 0, MAX_CAPACITY_MINUTES, 'Ausências');
  assertIntInRange(overheadPercent, 0, 90, 'Reserva para rotina e imprevistos');

  const nominalMinutes = people * hoursPerPersonMinutes;
  if (nominalMinutes > MAX_CAPACITY_MINUTES) {
    throw new DomainError(
      'INVALID_CAPACITY_INPUT',
      'As horas nominais da equipe excedem o limite permitido.',
    );
  }
  if (absenceMinutes > nominalMinutes) {
    throw new DomainError(
      'ABSENCE_EXCEEDS_CAPACITY',
      'As ausências não podem superar as horas disponíveis.',
    );
  }

  const afterAbsenceMinutes = nominalMinutes - absenceMinutes;
  const overheadMinutes =
    overheadPercent === 0 ? 0 : Math.ceil((afterAbsenceMinutes * overheadPercent) / 100);
  const effectiveMinutes = Math.max(0, afterAbsenceMinutes - overheadMinutes);

  return {
    nominalMinutes,
    absenceMinutes,
    afterAbsenceMinutes,
    overheadPercent,
    overheadMinutes,
    effectiveMinutes,
  };
}

/**
 * Compares required demand hours against effective team availability (T10/B07).
 * Aggregate balance never guarantees simultaneous shift coverage.
 */
export function calculateCapacity({ needMinutes, offerMinutes }: CapacityInput): CapacityResult {
  assertIntInRange(needMinutes, 0, MAX_CAPACITY_MINUTES, 'Horas necessárias');
  assertIntInRange(offerMinutes, 0, MAX_CAPACITY_MINUTES, 'Horas disponíveis');

  const balanceMinutes = offerMinutes - needMinutes;
  const deficitMinutes = Math.max(needMinutes - offerMinutes, 0);
  const surplusMinutes = Math.max(offerMinutes - needMinutes, 0);
  const utilizationPercent =
    offerMinutes === 0 ? null : Math.round((needMinutes / offerMinutes) * 1000) / 10;

  return {
    needMinutes,
    offerMinutes,
    balanceMinutes,
    deficitMinutes,
    surplusMinutes,
    utilizationPercent,
  };
}

/**
 * Compares two availability scenarios (A vs B) against a shared demand baseline (T11 / S-CAP-02).
 */
export function compareCapacityScenarios({
  needMinutes,
  scenarioAOfferMinutes,
  scenarioBOfferMinutes,
}: CompareCapacityInput): CompareCapacityResult {
  const scenarioA = calculateCapacity({ needMinutes, offerMinutes: scenarioAOfferMinutes });
  const scenarioB = calculateCapacity({ needMinutes, offerMinutes: scenarioBOfferMinutes });
  return {
    scenarioA,
    scenarioB,
    deltaBvsAMinutes: scenarioB.offerMinutes - scenarioA.offerMinutes,
  };
}
