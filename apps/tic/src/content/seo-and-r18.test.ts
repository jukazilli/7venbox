import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ARTICLES } from './articles.ts';

function collectTsxFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsxFiles(full));
    } else if (entry.name.endsWith('.tsx') && !entry.name.includes('.test.')) {
      results.push(full);
    }
  }
  return results;
}

describe('SEO metadata and R18 UX guardrails', () => {
  it('ensures all Tic articles have unique slugs, SEO description, coverAlt and internal CTA', () => {
    const slugs = new Set<string>();
    for (const article of ARTICLES) {
      expect(slugs.has(article.slug)).toBe(false);
      slugs.add(article.slug);
      expect(article.description.length).toBeGreaterThanOrEqual(50);
      expect(article.coverAlt.length).toBeGreaterThanOrEqual(10);
      expect(article.ctaHref.startsWith('/')).toBe(true);
    }
  });

  it('blocks em-dash (U+2014) and prohibited Star/Sparkles icons in UI components', () => {
    const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
    const dirs = [
      path.join(repoRoot, 'apps/hub/src/components'),
      path.join(repoRoot, 'apps/tic/src/components'),
      path.join(repoRoot, 'apps/painel/src/components'),
      path.join(repoRoot, 'packages/ui/src'),
    ];
    const files = dirs.flatMap((d) => collectTsxFiles(d));
    expect(files.length).toBeGreaterThan(5);

    for (const filePath of files) {
      const content = fs.readFileSync(filePath, 'utf8');
      const codeNoComments = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      expect(codeNoComments, `Em-dash found in ${filePath}`).not.toContain('\u2014');
      expect(codeNoComments, `Prohibited icon import in ${filePath}`).not.toMatch(
        /\b(Sparkles|Sparkle|Stars)\b/,
      );
    }
  });
});
