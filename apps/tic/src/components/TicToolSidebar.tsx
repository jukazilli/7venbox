import { AllowedIcon } from '@7venbox/ui';

export type TicModule = 'hours' | 'days';

export interface TicToolSidebarProps {
  readonly activeModule: TicModule;
  readonly activeMode: string;
  readonly onSelectMode?: (mode: string) => void;
}

const HOURS_MODES = [
  { id: 'trabalhadas', label: 'Horas trabalhadas', href: '/calculadora-de-horas' },
  { id: 'somar', label: 'Somar e subtrair', href: '/calculadora-de-horas?modo=somar' },
  { id: 'intervalo', label: 'Entre horários', href: '/calculadora-de-horas?modo=intervalo' },
  { id: 'converter', label: 'Converter horas', href: '/calculadora-de-horas?modo=converter' },
] as const;

const DAYS_MODES = [
  { id: 'contar', label: 'Contar dias', href: '/contador-de-dias' },
  { id: 'encontrar', label: 'Encontrar uma data', href: '/contador-de-dias?modo=encontrar' },
] as const;

/**
 * Shared desktop sidebar (>= 1080px) following Tic V13 R41 navigation hierarchy.
 * Only displays implemented modules; cross-module destinations are real links.
 */
export function TicToolSidebar({ activeModule, activeMode, onSelectMode }: TicToolSidebarProps) {
  return (
    <aside className="tic-side">
      <p className="tic-side__heading">Ferramentas</p>
      <nav className="tic-side__nav" aria-label="Ferramentas do Tic">
        {activeModule === 'hours' ? (
          <div>
            <div className="tic-side__group-label">
              <AllowedIcon name="Clock" size={18} />
              <span>Horas</span>
            </div>
            <div className="tic-side__subnav">
              {HOURS_MODES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="tic-side__link"
                  aria-current={activeMode === item.id ? 'page' : undefined}
                  onClick={() => onSelectMode?.(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <a className="tic-side__link" href="/calculadora-de-horas" style={{ gap: '0.5rem' }}>
            <AllowedIcon name="Clock" size={18} />
            <span>Horas</span>
          </a>
        )}

        {activeModule === 'days' ? (
          <div>
            <div className="tic-side__group-label">
              <AllowedIcon name="CalendarDays" size={18} />
              <span>Dias úteis</span>
            </div>
            <div className="tic-side__subnav">
              {DAYS_MODES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="tic-side__link"
                  aria-current={activeMode === item.id ? 'page' : undefined}
                  onClick={() => onSelectMode?.(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <a className="tic-side__link" href="/contador-de-dias" style={{ gap: '0.5rem' }}>
            <AllowedIcon name="CalendarDays" size={18} />
            <span>Dias úteis</span>
          </a>
        )}
      </nav>
    </aside>
  );
}
