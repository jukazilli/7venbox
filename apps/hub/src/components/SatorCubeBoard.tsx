import { useEffect, useRef, useState } from 'react';

const SATOR_ROWS = ['SATOR', 'AREPO', 'TENET', 'OPERA', 'ROTAS'] as const;

interface TileData {
  readonly key: string;
  readonly letter: string;
  readonly pos: string;
  readonly delayMs: number;
  readonly isCross: boolean;
}

const TILES: readonly TileData[] = SATOR_ROWS.flatMap((word, row) =>
  word.split('').map((letter, col) => ({
    key: `${row}-${col}`,
    letter,
    pos: `${col * 25}% ${row * 25}%`,
    delayMs: (row + col) * 70,
    isCross: row === 2 || col === 2,
  })),
);

export function SatorCubeBoard() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        setStep(0);
      }
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const node = stageRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInView(entry.isIntersecting);
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let tick = 0;
    const timer = window.setInterval(() => {
      const dialogOpen = Boolean(document.querySelector('dialog[open]'));
      if (reducedMotion || paused || hovered || !inView || dialogOpen || document.hidden) {
        return;
      }
      tick += 1;
      setStep((currentStep) => {
        const threshold = currentStep % 4 === 0 ? 5 : 3;
        if (tick >= threshold) {
          tick = 0;
          return currentStep + 1;
        }
        return currentStep;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [reducedMotion, paused, hovered, inView]);

  const angle = -90 * step;

  return (
    <div className="stage" ref={stageRef}>
      <div
        className="board"
        role="img"
        aria-label="Quadrado de Sator em 25 blocos que giram e revelam calendário, relógio e escala"
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') {
            setHovered(true);
          }
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') {
            setHovered(false);
          }
        }}
      >
        {TILES.map((tile) => (
          <span
            key={tile.key}
            className="t"
            style={
              {
                '--p': tile.pos,
                '--d': `${tile.delayMs}ms`,
              } as React.CSSProperties
            }
          >
            <span className="q" style={{ '--a': `${angle}deg` } as React.CSSProperties}>
              <b className={tile.isCross ? 'f f0 x' : 'f f0'}>{tile.letter}</b>
              <b className="f f1" />
              <b className="f f2" />
              <b className="f f3" />
            </span>
          </span>
        ))}
      </div>
      <button
        type="button"
        className="motion-toggle"
        hidden={reducedMotion}
        onClick={() => setPaused((prev) => !prev)}
      >
        {paused ? 'Retomar animação' : 'Pausar animação'}
      </button>
    </div>
  );
}
