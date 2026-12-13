import test from 'node:test';
import assert from 'node:assert/strict';
import { PHASES, PHASE_LABELS, phaseFromStage } from '../../src/domain/lifecycle/stage.js';

test('PHASES: 5 canonical Wyckoff phases', () => {
  assert.deepEqual(PHASES, ['accumulation', 'breakout', 'extension', 'exhaustion', 'distribution']);
});

test('PHASE_LABELS: every phase has a string label', () => {
  for (const p of PHASES) assert.equal(typeof PHASE_LABELS[p], 'string', `missing label for ${p}`);
});

test('phaseFromStage: null / unknown input', () => {
  assert.equal(phaseFromStage(null).phase, null);
  assert.equal(phaseFromStage('UNKNOWN').phase, null);
  assert.equal(phaseFromStage('MADE_UP').phase, null);
});

test('phaseFromStage: static mapping without features', () => {
  assert.equal(phaseFromStage('BASE').phase, 'accumulation');
  assert.equal(phaseFromStage('BUILDING').phase, 'breakout');
  assert.equal(phaseFromStage('ACCELERATION').phase, 'breakout');
  assert.equal(phaseFromStage('PRE_EXPANSION').phase, 'breakout');
  assert.equal(phaseFromStage('EXPANSION').phase, 'extension');
  assert.equal(phaseFromStage('POST_EXPANSION').phase, 'exhaustion');
  assert.equal(phaseFromStage('DECLINE').phase, null);
});

test('phaseFromStage: DECLINE flattens into accumulation, steep stays null', () => {
  const flat = phaseFromStage('DECLINE', { slope30: -0.2 });
  assert.equal(flat.phase, 'accumulation');
  assert.ok(flat.confidence >= 0.3 && flat.confidence < 0.6);

  const steep = phaseFromStage('DECLINE', { slope30: -1.5 });
  assert.equal(steep.phase, null);
  assert.equal(steep.confidence, 0);
});

test('phaseFromStage: POST_EXPANSION splits into distribution vs exhaustion', () => {
  const dist = phaseFromStage('POST_EXPANSION', { dd30: -45, volAccel: 1.2 });
  assert.equal(dist.phase, 'distribution');
  assert.ok(dist.confidence >= 0.7);

  const exhFading = phaseFromStage('POST_EXPANSION', { dd30: -15, volAccel: 0.6 });
  assert.equal(exhFading.phase, 'exhaustion');
  assert.ok(exhFading.confidence >= 0.7);

  const exhUnclear = phaseFromStage('POST_EXPANSION', { dd30: -15, volAccel: 1.5 });
  assert.equal(exhUnclear.phase, 'exhaustion');
  assert.ok(exhUnclear.confidence < 0.7);
});

test('phaseFromStage: reasons always non-empty string array', () => {
  for (const st of ['BASE', 'BUILDING', 'ACCELERATION', 'PRE_EXPANSION', 'EXPANSION', 'POST_EXPANSION', 'DECLINE', 'UNKNOWN']) {
    const r = phaseFromStage(st, { dd30: -10, volAccel: 1.0, slope30: 0 });
    assert.ok(Array.isArray(r.reasons));
    assert.ok(r.reasons.length > 0);
    assert.ok(r.reasons.every((x) => typeof x === 'string'));
  }
});
