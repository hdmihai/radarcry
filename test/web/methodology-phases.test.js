import { test } from 'node:test';
import assert from 'node:assert/strict';
import { methodologyMarkup } from '../../frontend/assets/js/views/methodology.js';
import { initLabels } from '../../frontend/assets/js/core/labels.js';

initLabels({
  labels: { stages: {}, phases: {}, signals: {}, risks: {}, hype: {}, catalysts: {}, states: {} },
  stageOrder: ['DECLINE', 'BASE', 'BUILDING', 'ACCELERATION', 'PRE_EXPANSION', 'EXPANSION', 'POST_EXPANSION'],
  phaseOrder: ['accumulation', 'breakout', 'extension', 'exhaustion', 'distribution'],
});

function rendered(node) {
  if (typeof node === 'string') return node;
  if (node && typeof node.outerHTML === 'string') return node.outerHTML;
  if (node && typeof node.innerHTML === 'string') return node.innerHTML;
  return String(node);
}

const PHASES_FIXTURE = [
  { phase: 'accumulation', label: 'Acumulare', meaning: 'bază laterală, minime stabile' },
  { phase: 'breakout', label: 'Ieșire', meaning: 'ieșirea din bază' },
  { phase: 'extension', label: 'Extindere', meaning: 'mișcarea în desfășurare' },
  { phase: 'exhaustion', label: 'Epuizare', meaning: 'impulsul slăbește' },
  { phase: 'distribution', label: 'Distribuție', meaning: 'retragere adâncă' },
];

test('methodology renders Faze Wyckoff section when phases present', () => {
  const out = rendered(methodologyMarkup({
    methodology: {
      phases: PHASES_FIXTURE,
      phaseOrder: ['accumulation', 'breakout', 'extension', 'exhaustion', 'distribution'],
    },
  }));
  assert.ok(out.includes('Faze Wyckoff'), `missing section title: ${out.slice(0, 500)}`);
  assert.ok(out.includes('accumulation'));
  assert.ok(out.includes('Acumulare'));
  assert.ok(out.includes('bază laterală'));
});

test('methodology hides Faze Wyckoff section when phases absent (old snapshot)', () => {
  const out = rendered(methodologyMarkup({ methodology: {} }));
  assert.ok(!out.includes('Faze Wyckoff'), `unexpected section in old snapshot`);
});

test('methodology renders phaseOrder canonical text', () => {
  const out = rendered(methodologyMarkup({
    methodology: {
      phases: PHASES_FIXTURE,
      phaseOrder: ['accumulation', 'breakout', 'extension', 'exhaustion', 'distribution'],
    },
  }));
  assert.ok(out.includes('accumulation → breakout'), `missing canonical order: ${out.slice(0, 500)}`);
});
