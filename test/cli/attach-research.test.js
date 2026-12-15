/**
 * CLI attachResearchCommand — only the early-exit paths are tested here: the
 * heavy lifting (attach + publish + backtest nesting) is covered by the use-case
 * tests (`attach-research.test.js`, `build-backtest.test.js`, `daily-snapshot.test.js`).
 * This file guards the CLI-level contract: a missing or corrupt latest.json must
 * skip cleanly without writing any file.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { attachResearchCommand } from '../../src/main.js';

test('missing latest.json skips without writing anything', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'cli-ar-'));
  try {
    const before = await readdir(dir);
    assert.equal(await attachResearchCommand({ out: dir }), 0);
    const after = await readdir(dir);
    assert.deepEqual(after, before, 'no files written');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('corrupt latest.json treated as missing (skips cleanly)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'cli-ar-'));
  try {
    await writeFile(join(dir, 'latest.json'), '{not valid json');
    assert.equal(await attachResearchCommand({ out: dir }), 0);
    const after = await readdir(dir);
    assert.deepEqual(after, ['latest.json'], 'only the corrupt file, nothing else');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
