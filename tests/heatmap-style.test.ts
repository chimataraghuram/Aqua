import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('dashboard heatmap intensity styles', () => {
  it('keeps every non-zero activity level visibly coloured in light and dark themes', () => {
    const css = readFileSync(new URL('../src/frontend/popup/style.css', import.meta.url), 'utf8');
    for (const level of [1, 2, 3, 4]) {
      expect(css).toContain(`.aqua-heatmap-cell.level-${level}`);
      expect(css).toContain(`body.dark .aqua-heatmap-cell.level-${level}`);
    }
  });
});
