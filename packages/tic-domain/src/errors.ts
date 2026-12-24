export type DomainErrorCode =
  | 'INVALID_INTEGER'
  | 'INVALID_DECIMAL'
  | 'INVALID_DURATION'
  | 'INVALID_CLOCK'
  | 'INVALID_ROW_COUNT'
  | 'NEXT_DAY_REQUIRED'
  | 'INTERVAL_TOO_LONG'
  | 'PAUSE_EXCEEDS_GROSS'
  | 'INVALID_DATE'
  | 'DATE_OUT_OF_RANGE'
  | 'INVALID_DATE_RANGE'
  | 'DATE_RANGE_TOO_LONG'
  | 'HOLIDAY_COVERAGE_UNAVAILABLE'
  | 'NO_USEFUL_WEEKDAY'
  | 'SHIFT_HORIZON_EXCEEDED'
  | 'CLOSED_DAY_OVERRIDE_REQUIRED'
  | 'INVALID_DEADLINE_INPUT';

export class DomainError extends Error {
  public readonly code: DomainErrorCode;

  public constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}
