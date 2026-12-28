import type { ProductIconKey } from '@7venbox/auth-core';

export function ProductGlyph({ id }: { readonly id: string | ProductIconKey }) {
  if (id === 'tic' || id === 'clock') {
    return (
      <svg className="hub-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    );
  }
  if (id === 'myfitpenpal' || id === 'dumbbell') {
    return (
      <svg className="hub-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6.5 6.5 17.5 17.5" />
        <path d="M3 10l4-4 2 2-4 4z" />
        <path d="M15 16l4-4 2 2-4 4z" />
        <path d="M4.5 4.5l3 3" />
        <path d="M16.5 16.5l3 3" />
      </svg>
    );
  }
  if (id === 'likify' || id === 'linka' || id === 'link') {
    return (
      <svg className="hub-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
        <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
      </svg>
    );
  }
  if (id === 'rekfy' || id === 'video') {
    return (
      <svg className="hub-icon" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="5" width="13" height="14" rx="2" />
        <path d="m16 10 5-3v10l-5-3" />
      </svg>
    );
  }
  return (
    <svg className="hub-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 22V3M5 4h13l-3 4.5 3 4.5H5" />
    </svg>
  );
}

export function SatorMark() {
  const cells: Array<{ readonly x: number; readonly y: number; readonly dark: boolean }> = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      cells.push({
        x: col * 10,
        y: row * 10,
        dark: row === 2 || col === 2,
      });
    }
  }
  return (
    <svg className="mark" aria-hidden="true" viewBox="0 0 49 49">
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x}
          y={cell.y}
          width={9}
          height={9}
          fill={cell.dark ? '#000' : '#C9C9CF'}
        />
      ))}
    </svg>
  );
}
