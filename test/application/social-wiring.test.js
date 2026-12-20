/**
 * E2E wiring (Faza 10 Sesiunea 2): after Python `research/__main__.py` writes
 * `data/research/social.json`, `attach-research` must read it and publish a
 * snapshot with `research.social.symbols.<SYMBOL>.mentions7d`.
 *
 * Uses runFixtureDays({days: 1}) for a schema-valid snapshot; the Python step
 * is simulated by writing a fixture social.json (Python side covered by
 * services/analyst-python/tests/test_research_main.py).
 */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { validateSchema } from '../../src/adapters/outbound/publishing/schema-validator.js';
import { ROOT, runFixtureDays } from '../fixture-run.js';
import { attachResearchCommand } from '../../src/main.js';

let run;

before(async () => {
  run = await runFixtureDays({ days: 1 });
});

after(async () => {
  await run?.cleanup();
});

test('research.social is attached when social.json exists', async () => {
  const socialFixture = {
    meta: { schemaVersion: '4.0.0', newsCount: 5 },
    symbols: {
      BTC: {
        mentions7d: 3,
        mentions30d: 5,
        sentimentScore: 0.5,
        narrativeMomentumScore: 60,
        latest: [],
      },
    },
  };
  const researchDir = join(run.outDir, 'research');
  await mkdir(researchDir, { recursive: true });
  await writeFile(join(researchDir, 'social.json'), JSON.stringify(socialFixture));

  assert.equal(await attachResearchCommand({ out: run.outDir, state: run.stateDir }), 0);

  const latest = JSON.parse(await readFile(join(run.outDir, 'latest.json'), 'utf8'));
  assert.ok(latest.research, 'research section present');
  assert.ok(latest.research.social, 'research.social present');
  assert.equal(latest.research.social.symbols.BTC.mentions7d, 3);
  assert.equal(latest.research.social.meta.newsCount, 5);
});

test('latest.json stays schema-valid after social attach', async () => {
  const schema = JSON.parse(await readFile(join(ROOT, 'schema/latest.schema.json'), 'utf8'));
  const latest = JSON.parse(await readFile(join(run.outDir, 'latest.json'), 'utf8'));
  assert.deepEqual(validateSchema(latest, schema), [], 'no schema errors');
});

test('research.social absent when social.json missing (regression guard)', async () => {
  const run2 = await runFixtureDays({ days: 1 });
  try {
    assert.equal(await attachResearchCommand({ out: run2.outDir, state: run2.stateDir }), 0);
    const latest2 = JSON.parse(await readFile(join(run2.outDir, 'latest.json'), 'utf8'));
    const r = latest2.research || {};
    assert.equal(r.social, undefined, 'social absent when social.json missing');
  } finally {
    await run2.cleanup();
  }
});
