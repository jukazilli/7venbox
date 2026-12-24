import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from './Button.tsx';
import { AllowedIcon } from './icons.tsx';

export type WizardStepStatus = 'current' | 'completed' | 'upcoming' | 'locked';

export interface WizardStepDefinition {
  readonly id: string;
  readonly label: string;
  readonly title: string;
  readonly description?: string;
  readonly status: WizardStepStatus;
}

export interface WizardShellProps {
  readonly brandLabel: string;
  readonly exitHref: string;
  readonly exitLabel?: string;
  readonly steps: readonly WizardStepDefinition[];
  readonly activeStepId: string;
  readonly onSelectStep: (stepId: string) => void;
  readonly onBack?: () => void;
  readonly backLabel?: string;
  readonly primaryLabel: string;
  readonly onPrimary: () => void;
  readonly primaryDisabled?: boolean;
  readonly secondaryFooterAction?: ReactNode;
  readonly errorSummary?: string | null;
  readonly children: ReactNode;
}

/**
 * Reusable accessible multistep wizard shell compliant with WIZARD_STANDARD (UX30-UX34)
 * and WCAG 2.2 (SC 2.4.11 Focus Not Obscured, SC 2.5.8 Target Size, SC 1.3.2 reading order).
 */
export function WizardShell({
  brandLabel,
  exitHref,
  exitLabel = 'Sair',
  steps,
  activeStepId,
  onSelectStep,
  onBack,
  backLabel = 'Voltar',
  primaryLabel,
  onPrimary,
  primaryDisabled = false,
  secondaryFooterAction,
  errorSummary,
  children,
}: WizardShellProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hasMountedRef = useRef(false);

  const activeIndex = Math.max(
    0,
    steps.findIndex((step) => step.id === activeStepId),
  );
  const activeStep = steps[activeIndex] ?? steps[0];

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    headingRef.current?.focus({ preventScroll: false });
  }, [activeStepId]);

  if (!activeStep) {
    return null;
  }

  return (
    <div className="sat-wizard">
      <header className="sat-wizard__header">
        <div className="sat-wizard__header-inner">
          <a className="tic-brand" href={exitHref} aria-label={`${brandLabel}, voltar ao início`}>
            {brandLabel}
            <span className="tic-brand__dot">.</span>
          </a>

          <p className="sat-wizard__mobile-step" aria-live="polite">
            Etapa {activeIndex + 1} de {steps.length} · {activeStep.label}
          </p>

          <a className="tic-btn tic-btn--tertiary" href={exitHref}>
            {exitLabel}
          </a>
        </div>

        <nav className="sat-wizard__nav" aria-label="Etapas do planejamento">
          <ol className="sat-wizard__steps">
            {steps.map((step, index) => {
              const isCurrent = step.id === activeStep.id;
              const isClickable = step.status === 'completed' || isCurrent;
              return (
                <li
                  key={step.id}
                  className={`sat-wizard__step sat-wizard__step--${isCurrent ? 'current' : step.status}`}
                >
                  {isClickable && !isCurrent ? (
                    <button
                      type="button"
                      className="sat-wizard__step-btn"
                      onClick={() => onSelectStep(step.id)}
                    >
                      <span className="sat-wizard__step-num" aria-hidden="true">
                        {step.status === 'completed' ? (
                          <AllowedIcon name="Check" size={14} />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span>{step.label}</span>
                      <span className="tic-sr-only"> (concluída)</span>
                    </button>
                  ) : (
                    <span
                      className="sat-wizard__step-label"
                      aria-current={isCurrent ? 'step' : undefined}
                    >
                      <span className="sat-wizard__step-num" aria-hidden="true">
                        {step.status === 'completed' && !isCurrent ? (
                          <AllowedIcon name="Check" size={14} />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span>{step.label}</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </header>

      <div className="sat-wizard__body">
        <div className="sat-wizard__panel">
          <h1 ref={headingRef} tabIndex={-1} className="tic-h1 sat-wizard__title">
            {activeStep.title}
          </h1>
          {activeStep.description ? (
            <p className="tic-tool-head__question">{activeStep.description}</p>
          ) : null}

          {errorSummary ? (
            <div className="tic-status tic-status--error" role="alert">
              {errorSummary}
            </div>
          ) : null}

          <div className="sat-wizard__content">{children}</div>
        </div>
      </div>

      <footer className="sat-wizard__footer">
        <div className="sat-wizard__footer-inner">
          <div className="sat-wizard__footer-left">
            {onBack ? (
              <Button content="text" variant="secondary" label={backLabel} onClick={onBack} />
            ) : null}
            {secondaryFooterAction}
          </div>
          <Button
            content="text"
            variant="primary"
            label={primaryLabel}
            disabled={primaryDisabled}
            onClick={onPrimary}
          />
        </div>
      </footer>
    </div>
  );
}
