/**
 * attach-research: propagă research.backtest (Faza 8b) fără să atingă
 * contractul existent pentru momentum/liquidity. Pure function test.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { attachResearch } from '../../src/application/use-cases/attach-research.js';

const BACKTEST_FIXTURE = {
  generatedAt: '2026-12-09T00:00:00Z',
  entries: [],
  family: [],
  trackRecord: { n: 0 },
};

test('attachResearch propagates backtest when present', () => {
  const snap = { schemaVersion: 'x', discovery: { rows: [] } };
  const result = attachResearch(snap, {
    momentum: { features: { X: {} } },
    backtest: BACKTEST_FIXTURE,
  });
  assert.ok(result.research.backtest, 'backtest should be propagated');
  assert.equal(result.research.backtest.entries.length, 0);
  assert.ok(result.research.momentum, 'momentum should still propagate');
  assert.equal('liquidity' in result.research, false, 'liquidity absent when not passed');
});

test('attachResearch without backtest leaves it absent', () => {
  const result = attachResearch({}, { momentum: { features: {} } });
  assert.equal('backtest' in result.research, false);
  assert.ok(result.research.momentum);
});

test('attachResearch with only backtest works', () => {
  const result = attachResearch({}, { backtest: BACKTEST_FIXTURE });
  assert.ok(result.research.backtest);
  assert.equal('momentum' in result.research, false);
  assert.equal('liquidity' in result.research, false);
});

test('attachResearch returns snapshot unchanged when research is all null', () => {
  const snap = { schemaVersion: 'x', discovery: { rows: [] } };
  const result = attachResearch(snap, { momentum: null, liquidity: null, backtest: null });
  assert.equal(result, snap, 'identity preserved when nothing to attach');
});
