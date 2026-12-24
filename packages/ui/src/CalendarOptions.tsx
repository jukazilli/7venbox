import { useState } from 'react';
import {
  DomainError,
  WEEKDAY_SHORT_LABELS,
  formatCivilDatePtBr,
  normalizeExcludedDates,
  parseCivilDate,
  type CivilCalendarConfig,
  type WeekdayFlags,
} from '@7venbox/tic-domain';
import { Button } from './Button.tsx';
import { Field } from './Field.tsx';

export interface CalendarOptionsProps {
  readonly idPrefix: string;
  readonly value: CivilCalendarConfig;
  readonly onChange: (next: CivilCalendarConfig) => void;
}

/**
 * Reusable calendar configuration (national fixed holidays 2026-2027,
 * active weekdays, and manual blocked dates) shared by Dias and Prazos.
 */
export function CalendarOptions({ idPrefix, value, onChange }: CalendarOptionsProps) {
  const [dateDraft, setDateDraft] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);

  function toggleNational(checked: boolean): void {
    onChange({ ...value, national: checked });
  }

  function toggleWeekday(index: number, checked: boolean): void {
    const next = [...value.weekdays] as [
      boolean,
      boolean,
      boolean,
      boolean,
      boolean,
      boolean,
      boolean,
    ];
    next[index] = checked;
    onChange({ ...value, weekdays: next as WeekdayFlags });
  }

  function addBlockedDate(): void {
    const trimmed = dateDraft.trim();
    if (trimmed === '') {
      setDateError('Escolha uma data para bloquear.');
      return;
    }

    try {
      parseCivilDate(trimmed);
      const nextExcluded = normalizeExcludedDates([...value.excluded, trimmed]);
      onChange({ ...value, excluded: nextExcluded });
      setDateDraft('');
      setDateError(null);
    } catch (err) {
      setDateError(err instanceof DomainError ? err.message : 'Informe uma data válida.');
    }
  }

  function removeBlockedDate(iso: string): void {
    onChange({
      ...value,
      excluded: value.excluded.filter((item) => item !== iso),
    });
  }

  const normalizedExcluded = normalizeExcludedDates(value.excluded);

  return (
    <div className="tic-calendar">
      <div className="tic-calendar__national">
        <label className="tic-check">
          <input
            type="checkbox"
            checked={value.national}
            onChange={(e) => toggleNational(e.target.checked)}
          />
          Excluir feriados nacionais fixos (Brasil, 2026 e 2027)
        </label>
        <p className="tic-calendar__note">
          Feriados móveis, estaduais, municipais e pontos facultativos devem ser adicionados
          manualmente abaixo.
        </p>
      </div>

      <fieldset className="tic-weekdays">
        <legend className="tic-weekdays__legend">Dias úteis considerados</legend>
        <div className="tic-weekdays__grid">
          {WEEKDAY_SHORT_LABELS.map((label, index) => (
            <label className="tic-check tic-weekdays__item" key={label}>
              <input
                type="checkbox"
                checked={value.weekdays[index] ?? false}
                onChange={(e) => toggleWeekday(index, e.target.checked)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="tic-calendar__add">
        <Field
          id={`${idPrefix}-blocked-date`}
          label="Feriados locais e folgas"
          type="date"
          value={dateDraft}
          error={dateError}
          onChange={(e) => {
            setDateDraft(e.target.value);
            if (dateError) {
              setDateError(null);
            }
          }}
        />
        <Button
          content="text"
          variant="secondary"
          label="Adicionar data"
          onClick={addBlockedDate}
        />
      </div>

      {normalizedExcluded.length > 0 ? (
        <ul className="tic-blocked-list" aria-label="Datas bloqueadas manualmente">
          {normalizedExcluded.map((iso) => {
            const label = formatCivilDatePtBr(iso);
            return (
              <li className="tic-blocked-list__item" key={iso}>
                <span>{label}</span>
                <Button
                  content="icon"
                  variant="secondary"
                  icon="X"
                  accessibleName={`Remover data ${label}`}
                  onClick={() => removeBlockedDate(iso)}
                />
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
