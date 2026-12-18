import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lifecycle, lifecycleProps } from '../../frontend/assets/js/views/widgets.js';
import { initLabels } from '../../frontend/assets/js/core/labels.js';

initLabels({
  labels: {
    stages: { BASE: 'Baza', EXPANSION: 'Expansiune' },
    signals: {}, risks: {}, hype: {}, catalysts: {}, states: {},
    phases: {
      accumulation: 'Acumulare',
      breakout: 'Iesire',
      extension: 'Extindere',
      exhaustion: 'Epuizare',
      distribution: 'Distributie',
    },
  },
  stageOrder: ['DECLINE', 'BASE', 'BUILDING', 'ACCELERATION', 'PRE_EXPANSION', 'EXPANSION', 'POST_EXPANSION'],
  phaseOrder: ['accumulation', 'breakout', 'extension', 'exhaustion', 'distribution'],
});

function rendered(node) {
  if (typeof node === 'string') return node;
  if (node && typeof node.outerHTML === 'string') return node.outerHTML;
  if (node && typeof node.innerHTML === 'string') return node.innerHTML;
  return String(node);
}

test('lifecycleProps: maps stageProxy to proxy and phase fields', () => {
  const p = lifecycleProps({
    stageProxy: true,
    phase: 'accumulation',
    phaseLabel: 'Acumulare',
    phaseConfidence: 0.82,
  });
  assert.deepEqual(p, {
    proxy: true,
    phase: 'accumulation',
    phaseLabel: 'Acumulare',
    phaseConfidence: 0.82,
  });
});

test('lifecycleProps: defaults for empty candidate', () => {
  const p = lifecycleProps({});
  assert.deepEqual(p, {
    proxy: false,
    phase: null,
    phaseLabel: null,
    phaseConfidence: null,
  });
});

test('lifecycleProps: safe with no args and null', () => {
  assert.equal(lifecycleProps().proxy, false);
  assert.equal(lifecycleProps(null).proxy, false);
});

test('lifecycleProps + lifecycle: renders phase badge when phase set', () => {
  const c = {
    stage: 'BASE',
    stageProxy: false,
    phase: 'accumulation',
    phaseLabel: 'Acumulare',
    phaseConfidence: 0.82,
  };
  const html = rendered(lifecycle(c.stage, lifecycleProps(c)));
  assert.match(html, /badge-phase/);
  assert.match(html, /badge-phase-accumulation/);
  assert.match(html, /Acumulare/);
});

test('lifecycleProps + lifecycle: no badge when phase null (backward compat)', () => {
  const c = { stage: 'BASE', stageProxy: false, phase: null };
  const html = rendered(lifecycle(c.stage, lifecycleProps(c)));
  assert.doesNotMatch(html, /badge-phase/);
});

test('lifecycleProps: output identical to explicit lifecycle call', () => {
  const c = { stage: 'BASE', stageProxy: true, phase: 'breakout', phaseLabel: 'Iesire', phaseConfidence: 0.5 };
  const a = rendered(lifecycle(c.stage, lifecycleProps(c)));
  const b = rendered(lifecycle(c.stage, { proxy: true, phase: 'breakout', phaseLabel: 'Iesire', phaseConfidence: 0.5 }));
  assert.equal(a, b);
});
