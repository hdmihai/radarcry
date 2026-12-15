/**
 * CLI argument parsing: the thin parser that turns argv into an options bag.
 * It must never coerce types, must accept kebab-case, and must default the
 * command to 'help' when nothing is given — misreads here would run a live
 * scan when the operator expected a dry run.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseArgs } from '../../src/main.js';

test('empty argv -> help default', () => {
  assert.deepEqual(parseArgs([]), { _: 'help' });
});

test('single positional -> command only', () => {
  assert.deepEqual(parseArgs(['scan']), { _: 'scan' });
});

test('boolean flag at end of argv -> true', () => {
  assert.deepEqual(parseArgs(['scan', '--fixtures']), { _: 'scan', fixtures: true });
});

test('flag with value', () => {
  assert.deepEqual(parseArgs(['scan', '--limit', '1000']), { _: 'scan', limit: '1000' });
});

test('mixed boolean and value flags', () => {
  assert.deepEqual(parseArgs(['scan', '--fixtures', '--limit', '500']),
    { _: 'scan', fixtures: true, limit: '500' });
});

test('kebab-case flag -> camelCase key', () => {
  assert.deepEqual(parseArgs(['scan', '--simulate-days', '30']),
    { _: 'scan', simulateDays: '30' });
});

test('multiple hyphens in one flag', () => {
  assert.deepEqual(parseArgs(['scan', '--foo-bar-baz', 'v']),
    { _: 'scan', fooBarBaz: 'v' });
});

test('flag followed by another flag -> first is boolean', () => {
  assert.deepEqual(parseArgs(['scan', '--out', '--fixtures']),
    { _: 'scan', out: true, fixtures: true });
});

test('single-dash token is a value, not a flag', () => {
  assert.deepEqual(parseArgs(['scan', '--limit', '-5']),
    { _: 'scan', limit: '-5' });
});

test('ISO date value accepted verbatim', () => {
  assert.deepEqual(parseArgs(['scan', '--at', '2026-01-01T00:00:00Z']),
    { _: 'scan', at: '2026-01-01T00:00:00Z' });
});

test('numeric values stay strings (no coercion)', () => {
  const r = parseArgs(['scan', '--limit', '1000', '--deep', '60']);
  assert.equal(r.limit, '1000');
  assert.equal(typeof r.limit, 'string');
  assert.equal(typeof r.deep, 'string');
});

test('positional before flags is ignored', () => {
  assert.deepEqual(parseArgs(['scan', 'pos1', '--fixtures']),
    { _: 'scan', fixtures: true });
});

test('--out data (value path)', () => {
  assert.deepEqual(parseArgs(['scan', '--out', 'data']),
    { _: 'scan', out: 'data' });
});

test('single-letter flag', () => {
  assert.deepEqual(parseArgs(['scan', '--v', 'x']),
    { _: 'scan', v: 'x' });
});

test('--verbose at end -> boolean true', () => {
  assert.deepEqual(parseArgs(['scan', '--verbose']),
    { _: 'scan', verbose: true });
});
