import type { ReactNode } from 'react';
import { AllowedIcon } from './icons.tsx';

export interface DisclosureProps {
  readonly summary: string;
  readonly children: ReactNode;
  readonly defaultOpen?: boolean;
}

export function Disclosure({ summary, children, defaultOpen = false }: DisclosureProps) {
  return (
    <details className="tic-disclosure" open={defaultOpen}>
      <summary className="tic-disclosure__summary">
        <span>{summary}</span>
        <AllowedIcon name="ChevronDown" size={18} className="tic-disclosure__chevron" />
      </summary>
      <div className="tic-disclosure__body">{children}</div>
    </details>
  );
}
