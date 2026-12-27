/**
 * E2E wiring (Faza 11 S3): run-scan computes `snapshot.fundamentals` via
 * DefiLlama (protocols + fees + dexs + revenue). The published snapshot must
 * carry the top-level aggregate valuation block (P/S, P/F, TVL/MC).
 *
 * Unlike social-wiring (side file simulation), fundamentals is computed inline
 * by run-scan. This test verifies the wiring end-to-end via runFixtureDays.
 */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { validateSchema } from '../../src/adapters/outbound/publishing/schema-validator.js';
import { ROOT, runFixtureDays } from '../fixture-run.js';

let run;
let schema;

before(async () => {
  run = await runFixtureDays({ days: 1 });
  schema = JSON.parse(await readFile(join(ROOT, 'schema/latest.schema.json'), 'utf8'));
});

after(async () => {
  await run?.cleanup();
});

test('snapshot.fundamentals is present after fixture scan', async () => {
  const latest = JSON.parse(await readFile(join(run.outDir, 'latest.json'), 'utf8'));
  assert.ok(latest.fundamentals, 'fundamentals present');
  assert.equal(typeof latest.fundamentals, 'object', 'fundamentals is object');
  assert.ok('count' in latest.fundamentals, 'has count');
  assert.ok('medianPs' in latest.fundamentals, 'has medianPs');
  assert.ok('medianPf' in latest.fundamentals, 'has medianPf');
  assert.ok('medianTvlMc' in latest.fundamentals, 'has medianTvlMc');
  assert.ok('coverage' in latest.fundamentals, 'has coverage');
  assert.ok('filters' in latest.fundamentals, 'has filters');
});

test('snapshot.fundamentals has expected shape', async () => {
  const latest = JSON.parse(await readFile(join(run.outDir, 'latest.json'), 'utf8'));
  const f = latest.fundamentals;
  assert.ok(Number.isInteger(f.count), 'count integer');
  assert.ok(f.count >= 0, 'count >= 0');
  assert.ok(f.coverage && typeof f.coverage === 'object', 'coverage object');
  assert.ok(Number.isInteger(f.coverage.protocolsIn), 'protocolsIn integer');
  assert.ok(Number.isInteger(f.coverage.feesIn), 'feesIn integer');
  assert.ok(Number.isInteger(f.coverage.revenueIn), 'revenueIn integer');
  assert.ok(Number.isInteger(f.coverage.dexsIn), 'dexsIn integer');
  assert.ok(f.filters && typeof f.filters === 'object', 'filters object');
  assert.equal(typeof f.filters.minTvl, 'number', 'minTvl number');
  assert.equal(typeof f.filters.minMcap, 'number', 'minMcap number');
});

test('latest.json stays schema-valid with fundamentals attached', async () => {
  const latest = JSON.parse(await readFile(join(run.outDir, 'latest.json'), 'utf8'));
  const errors = validateSchema(latest, schema);
  assert.deepEqual(errors, [], 'snapshot must be schema-valid');
});

test('fundamentals medians are numbers when count > 0, null when count === 0', async () => {
  const latest = JSON.parse(await readFile(join(run.outDir, 'latest.json'), 'utf8'));
  const f = latest.fundamentals;
  if (f.count > 0) {
    const hasAnyMedian = f.medianPs != null || f.medianPf != null || f.medianTvlMc != null;
    assert.ok(hasAnyMedian, 'at least one median must be present when count > 0');
  } else {
    assert.equal(f.medianPs, null, 'medianPs null when count=0');
    assert.equal(f.medianPf, null, 'medianPf null when count=0');
    assert.equal(f.medianTvlMc, null, 'medianTvlMc null when count=0');
  }
});
