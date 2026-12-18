import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const viewsDir = join(__dirname, '../../frontend/assets/js/views');
const read = (f) => readFileSync(join(viewsDir, f), 'utf8');

// Contract de wiring (P1): fiecare caller trebuie sa foloseasca lifecycleProps(c),
// nu obiectul literal { proxy: c.stageProxy }. Altfel badge-ul phase e invizibil.
const CALLERS = [
  { file: 'drawer.js', uses: 1 },
  { file: 'hero.js', uses: 1 },
  { file: 'opportunities.js', uses: 1 },
  { file: 'radar.js', uses: 2 },
];

test('wiring: widgets.js exports lifecycleProps', () => {
  const src = read('widgets.js');
  assert.match(src, /export\s+function\s+lifecycleProps\s*\(/,
    'widgets.js must export lifecycleProps');
});

for (const { file, uses } of CALLERS) {
  test(`wiring: ${file} uses lifecycleProps(${uses}x) and no legacy pattern`, () => {
    const src = read(file);
    assert.match(src, /import\s*\{[^}]*\blifecycleProps\b[^}]*\}\s*from\s*['"]\.\/widgets\.js['"]/,
      `${file} must import lifecycleProps from ./widgets.js`);
    const count = (src.match(/\blifecycleProps\s*\(/g) || []).length;
    assert.equal(count, uses, `${file} must call lifecycleProps() exactly ${uses}x, got ${count}`);
    assert.doesNotMatch(src, /\{\s*proxy:\s*c\.stageProxy\s*\}/,
      `${file} must not use old { proxy: c.stageProxy } pattern`);
  });
}
