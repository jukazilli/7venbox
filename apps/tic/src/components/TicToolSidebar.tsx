import { AllowedIcon } from '@7venbox/ui';

export type TicModule = 'hours' | 'days' | 'deadline' | 'capacity' | 'schedule';

export interface TicToolSidebarProps {
  readonly activeModule: TicModule;
  readonly activeMode: string;
  readonly onSelectMode?: (mode: string) => void;
}

const HOURS_MODES = [
  { id: 'trabalhadas', label: 'Horas trabalhadas' },
  { id: 'somar', label: 'Somar e subtrair' },
  { id: 'intervalo', label: 'Entre horários' },
  { id: 'converter', label: 'Converter horas' },
] as const;

const DAYS_MODES = [
  { id: 'contar', label: 'Contar dias' },
  { id: 'encontrar', label: 'Encontrar uma data' },
] as const;

const CAPACITY_MODES = [
  { id: 'direto', label: 'Saldo direto' },
  { id: 'cenarios', label: 'Comparar cenários' },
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

        <a
          className="tic-side__link"
          href="/planejador-de-prazos"
          aria-current={activeModule === 'deadline' ? 'page' : undefined}
          style={{ gap: '0.5rem' }}
        >
          <AllowedIcon name="CalendarCheck" size={18} />
          <span>Prazos de entrega</span>
        </a>

        {activeModule === 'capacity' ? (
          <div>
            <div className="tic-side__group-label">
              <AllowedIcon name="Users" size={18} />
              <span>Capacidade</span>
            </div>
            <div className="tic-side__subnav">
              {CAPACITY_MODES.map((item) => (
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
          <a className="tic-side__link" href="/calculadora-de-capacidade" style={{ gap: '0.5rem' }}>
            <AllowedIcon name="Users" size={18} />
            <span>Capacidade</span>
          </a>
        )}

        <a
          className="tic-side__link"
          href="/planejador-de-escalas"
          aria-current={activeModule === 'schedule' ? 'page' : undefined}
          style={{ gap: '0.5rem' }}
        >
          <AllowedIcon name="CalendarRange" size={18} />
          <span>Escalas de trabalho</span>
        </a>
      </nav>
    </aside>
  );
}
