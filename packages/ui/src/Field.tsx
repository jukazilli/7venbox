import type { InputHTMLAttributes } from 'react';

export interface FieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'id' | 'className'
> {
  readonly id: string;
  readonly label: string;
  readonly unit?: string;
  readonly hint?: string;
  readonly error?: string | null;
  readonly compact?: boolean;
}

export function Field({
  id,
  label,
  unit,
  hint,
  error,
  compact = false,
  ...inputProps
}: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={compact ? 'tic-field tic-field--compact' : 'tic-field'}>
      <label className="tic-field__label" htmlFor={id}>
        {label}
        {unit ? <span className="tic-field__unit"> ({unit})</span> : null}
      </label>
      <input
        {...inputProps}
        id={id}
        className={error ? 'tic-field__input tic-field__input--invalid' : 'tic-field__input'}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
      />
      {hint ? (
        <span id={hintId} className="tic-field__hint">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={errorId} className="tic-field__error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
