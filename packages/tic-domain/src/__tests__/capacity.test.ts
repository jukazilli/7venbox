import { describe, expect, it } from 'vitest';
import {
  DomainError,
  calculateCapacity,
  calculateGroupAvailability,
  compareCapacityScenarios,
} from '../index.ts';

describe('capacity domain engine (T10/T11 / B05/B07 oracles)', () => {
  it('matches B05/B07: group availability with absences and capacity balance', () => {
    const group = calculateGroupAvailability({
      people: 3,
      hoursPerPersonMinutes: 2400,
      absenceMinutes: 720,
    });
    expect(group.nominalMinutes).toBe(7200);
    expect(group.afterAbsenceMinutes).toBe(6480);
    expect(group.overheadMinutes).toBe(0);
    expect(group.effectiveMinutes).toBe(6480);

    const deficit = calculateCapacity({ needMinutes: 7200, offerMinutes: group.effectiveMinutes });
    expect(deficit.balanceMinutes).toBe(-720);
    expect(deficit.deficitMinutes).toBe(720);
    expect(deficit.surplusMinutes).toBe(0);

    const surplus = calculateCapacity({ needMinutes: 7200, offerMinutes: 7800 });
    expect(surplus.surplusMinutes).toBe(600);
    expect(surplus.deficitMinutes).toBe(0);

    const zeroOffer = calculateCapacity({ needMinutes: 7200, offerMinutes: 0 });
    expect(zeroOffer.deficitMinutes).toBe(7200);
    expect(zeroOffer.utilizationPercent).toBeNull();
  });

  it('rejects absences exceeding nominal capacity', () => {
    expect(() =>
      calculateGroupAvailability({
        people: 2,
        hoursPerPersonMinutes: 120,
        absenceMinutes: 300,
      }),
    ).toThrow(DomainError);
  });

  it('applies conservative overhead reserve percentage on top of after-absence hours', () => {
    const group = calculateGroupAvailability({
      people: 3,
      hoursPerPersonMinutes: 2400,
      absenceMinutes: 720,
      overheadPercent: 10,
    });
    expect(group.afterAbsenceMinutes).toBe(6480);
    expect(group.overheadMinutes).toBe(648);
    expect(group.effectiveMinutes).toBe(5832);
  });

  it('compares scenarios A and B preserving A when B changes (S-CAP-02)', () => {
    const initial = compareCapacityScenarios({
      needMinutes: 7200,
      scenarioAOfferMinutes: 7200,
      scenarioBOfferMinutes: 6600,
    });
    expect(initial.scenarioA.balanceMinutes).toBe(0);
    expect(initial.scenarioB.deficitMinutes).toBe(600);
    expect(initial.deltaBvsAMinutes).toBe(-600);

    const adjusted = compareCapacityScenarios({
      needMinutes: 7200,
      scenarioAOfferMinutes: 7200,
      scenarioBOfferMinutes: 7800,
    });
    expect(adjusted.scenarioA.balanceMinutes).toBe(0);
    expect(adjusted.scenarioB.surplusMinutes).toBe(600);
    expect(adjusted.deltaBvsAMinutes).toBe(600);
  });
});
