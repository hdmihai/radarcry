import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lifecycle } from '../../frontend/assets/js/views/widgets.js';
import { initLabels } from '../../frontend/assets/js/core/labels.js';

// Initializează labels (simulează methodology dintr-un snapshot fresh)
initLabels({
  labels: {
    stages: { BASE: 'Bază', EXPANSION: 'Expansiune' },
    signals: {}, risks: {}, hype: {}, catalysts: {}, states: {},
    phases: {
      accumulation: 'Acumulare',
      breakout: 'Ieșire',
      extension: 'Extindere',
      exhaustion: 'Epuizare',
      distribution: 'Distribuție',
    },
  },
  stageOrder: ['DECLINE', 'BASE', 'BUILDING', 'ACCELERATION', 'PRE_EXPANSION', 'EXPANSION', 'POST_EXPANSION'],
  phaseOrder: ['accumulation', 'breakout', 'extension', 'exhaustion', 'distribution'],
});

// Convertor flexibil pentru output-ul html`` (string, TemplateResult, sau DOM node)
function rendered(node) {
  if (typeof node === 'string') return node;
  if (node && typeof node.outerHTML === 'string') return node.outerHTML;
  if (node && typeof node.innerHTML === 'string') return node.innerHTML;
  return String(node);
}

test('lifecycle with phase renders badge class + label + confidence', () => {
  const out = rendered(lifecycle('BASE', {
    phase: 'accumulation',
    phaseLabel: 'Acumulare',
    phaseConfidence: 0.8,
  }));
  assert.ok(out.includes('badge-phase-accumulation'), `missing badge class: ${out}`);
  assert.ok(out.includes('Acumulare'), `missing label: ${out}`);
  assert.ok(out.includes('80% incredere'), `missing confidence title: ${out}`);
});

test('lifecycle without phase renders no badge (backward compat)', () => {
  const out = rendered(lifecycle('BASE', {}));
  assert.ok(!out.includes('badge-phase'), `unexpected badge: ${out}`);
});

test('lifecycle falls back to L.phases when phaseLabel absent', () => {
  const out = rendered(lifecycle('BASE', { phase: 'breakout' }));
  assert.ok(out.includes('Ieșire'), `expected fallback from L.phases: ${out}`);
});

test('lifecycle renders badge without title when confidence absent', () => {
  const out = rendered(lifecycle('BASE', { phase: 'accumulation', phaseLabel: 'Acumulare' }));
  assert.ok(out.includes('badge-phase-accumulation'));
  assert.ok(!out.includes('title='), `unexpected title attr: ${out}`);
});
