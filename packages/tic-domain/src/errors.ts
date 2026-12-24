export type DomainErrorCode =
  | 'INVALID_INTEGER'
  | 'INVALID_DECIMAL'
  | 'INVALID_DURATION'
  | 'INVALID_CLOCK'
  | 'INVALID_ROW_COUNT'
  | 'NEXT_DAY_REQUIRED'
  | 'INTERVAL_TOO_LONG'
  | 'PAUSE_EXCEEDS_GROSS';

export class DomainError extends Error {
  public readonly code: DomainErrorCode;

  public constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}
