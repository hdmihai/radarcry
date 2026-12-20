/**
 * CLI fetchNewsCommand — verifies fetch-news writes data/raw/news.json with
 * the news adapter contract (items, fetchedAt, sourceCount, itemCount, errors).
 *
 * Uses a stubbed globalThis.fetch so no real network call happens.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fetchNewsCommand, parseArgs } from '../../src/main.js';
import { createNews } from '../../src/adapters/outbound/providers/news.js';

const RSS_SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>Test Feed</title>
  <item>
    <title>Bitcoin rallies on ETF inflows</title>
    <link>https://example.com/a</link>
    <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
    <description>&lt;p&gt;BTC up.&lt;/p&gt;</description>
  </item>
</channel></rss>`;

test('fetchNewsCommand writes news.json via stubbed fetch', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'cli-fn-'));
  const orig = globalThis.fetch;
  try {
    globalThis.fetch = async () => ({ ok: true, text: async () => RSS_SAMPLE });
    const code = await fetchNewsCommand({ out: dir });
    assert.equal(code, 0);
    const raw = await readFile(join(dir, 'news.json'), 'utf8');
    const data = JSON.parse(raw);
    assert.ok(data.fetchedAt, 'fetchedAt present');
    assert.ok(Array.isArray(data.items), 'items array');
    assert.equal(typeof data.itemCount, 'number');
    assert.equal(typeof data.sourceCount, 'number');
    // Contract briefing §2: errors? is optional — absent when all sources succeed,
    // array when at least one fails. Assert the contract, not a particular shape.
    assert.ok(data.errors === undefined || Array.isArray(data.errors), 'errors optional (array or absent)');
    assert.ok(data.itemCount > 0, 'at least one item parsed');
  } finally {
    globalThis.fetch = orig;
    await rm(dir, { recursive: true, force: true });
  }
});

test('fetchNewsCommand handles all sources failing gracefully', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'cli-fn-'));
  const orig = globalThis.fetch;
  try {
    globalThis.fetch = async () => { throw new Error('network down'); };
    const code = await fetchNewsCommand({ out: dir });
    assert.equal(code, 0);
    const data = JSON.parse(await readFile(join(dir, 'news.json'), 'utf8'));
    assert.equal(data.items.length, 0);
    assert.ok(data.errors.length > 0, 'errors reported');
  } finally {
    globalThis.fetch = orig;
    await rm(dir, { recursive: true, force: true });
  }
});

test('createNews with stubbed fetchImpl parses items', async () => {
  const n = createNews({ fetchImpl: async () => ({ ok: true, text: async () => RSS_SAMPLE }) });
  const result = await n.fetchAll();
  assert.ok(result.items.length > 0);
  assert.equal(result.items[0].title, 'Bitcoin rallies on ETF inflows');
  assert.equal(result.items[0].link, 'https://example.com/a');
});

test('parseArgs parses fetch-news --out', () => {
  const o = parseArgs(['fetch-news', '--out', 'data/raw']);
  assert.equal(o._, 'fetch-news');
  assert.equal(o.out, 'data/raw');
});
