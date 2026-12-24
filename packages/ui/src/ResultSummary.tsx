import type { ReactNode } from 'react';
import { Disclosure } from './Disclosure.tsx';

export interface ResultFact {
  readonly label: string;
  readonly value: string;
}

export interface ResultSummaryProps {
  readonly label: string;
  readonly value: string;
  readonly context?: string;
  readonly facts?: readonly ResultFact[];
  readonly details?: ReactNode;
  readonly detailsSummary?: string;
  readonly actions?: ReactNode;
}

export function ResultSummary({
  label,
  value,
  context,
  facts,
  details,
  detailsSummary = 'Ver detalhes do cálculo',
  actions,
}: ResultSummaryProps) {
  const hasDetails = Boolean(details) || (facts && facts.length > 0);

  return (
    <section className="tic-result" aria-label="Resultado">
      <p className="tic-result__label">{label}</p>
      <div className="tic-result__value">{value}</div>
      {context ? <p className="tic-result__context">{context}</p> : null}
      {hasDetails ? (
        <Disclosure summary={detailsSummary}>
          {facts && facts.length > 0 ? (
            <dl className="tic-facts">
              {facts.map((fact) => (
                <div className="tic-facts__row" key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {details}
        </Disclosure>
      ) : null}
      {actions ? <div className="tic-result__actions">{actions}</div> : null}
    </section>
  );
}
