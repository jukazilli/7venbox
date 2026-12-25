import type { RevisionDiffLine } from './types.ts';

/**
 * Simple deterministic LCS line diff for human editorial revision comparison.
 */
export function computeLineDiff(
  previousText: string,
  nextText: string,
): readonly RevisionDiffLine[] {
  const a = previousText.replace(/\r\n/g, '\n').split('\n');
  const b = nextText.replace(/\r\n/g, '\n').split('\n');
  const m = a.length;
  const n = b.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array.from({ length: n + 1 }, () => 0),
  );

  for (let i = m - 1; i >= 0; i -= 1) {
    const row = dp[i];
    const nextRow = dp[i + 1];
    if (!row || !nextRow) continue;
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        row[j] = (nextRow[j + 1] ?? 0) + 1;
      } else {
        row[j] = Math.max(nextRow[j] ?? 0, row[j + 1] ?? 0);
      }
    }
  }

  const diff: RevisionDiffLine[] = [];
  let i = 0;
  let j = 0;

  while (i < m && j < n) {
    const lineA = a[i] ?? '';
    const lineB = b[j] ?? '';
    if (lineA === lineB) {
      diff.push({ type: 'same', text: lineA });
      i += 1;
      j += 1;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      diff.push({ type: 'removed', text: lineA });
      i += 1;
    } else {
      diff.push({ type: 'added', text: lineB });
      j += 1;
    }
  }

  while (i < m) {
    diff.push({ type: 'removed', text: a[i] ?? '' });
    i += 1;
  }
  while (j < n) {
    diff.push({ type: 'added', text: b[j] ?? '' });
    j += 1;
  }

  return diff;
}
