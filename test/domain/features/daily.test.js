import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dailyFeatures } from '../../../src/domain/features/daily.js';

const k = (t, l, c) => ({ t, o: c, h: c + 0.5, l, c, v: 1000 });

test('dailyFeatures: low20 is min of last 20, excludes older low', () => {
  const candles = [];
  for (let i = 0; i < 25; i += 1) {
    candles.push(k(1_000_000 + i * 86_400_000, 100 - i * 0.1, 100 + i * 0.01));
  }
  // Distinct low at index 2 — outside last 20 (indices 5..24), inside last 30 (indices 0..24)
  candles[2].l = 50;

  const f = dailyFeatures(candles);
  assert.ok(f, 'features should compute for 25 candles');
  assert.equal(f.bars, 25);
  assert.equal(f.low30, 50, 'low30 catches the outlier at index 2');
  const expectedLow20 = Math.min(...candles.slice(-20).map((c) => c.l));
  assert.equal(f.low20, expectedLow20, 'low20 = min of last 20 candles');
  assert.notEqual(f.low20, 50, 'low20 excludes outlier outside its window');
  assert.ok(f.low20 > 50, 'low20 sits in the recent band (97-99 range)');
});

test('dailyFeatures: returns null when <20 candles', () => {
  const short = Array.from({ length: 19 }, (_, i) => k(1_000_000 + i * 86_400_000, 90, 100));
  assert.equal(dailyFeatures(short), null);
});
