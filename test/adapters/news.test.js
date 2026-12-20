/**
 * Contract tests for the NEWS RSS adapter.
 *
 * Fixtures: inline RSS 2.0 + Atom strings (real feeds are too large and change
 * daily; the patterns are what matter). fetchImpl is stubbed with a fake
 * Response object matching the real fetch contract { ok, status, text() }.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  htmlUnescape,
  parseRss,
  createNews,
  NEWS_SOURCES,
} from '../../src/adapters/outbound/providers/news.js';

const RSS_SIMPLE = `<?xml version="1.0"?>
<rss version="2.0"><channel>
  <title>Test Feed</title>
  <item>
    <title>Bitcoin hits $100k as ETH rallies</title>
    <link>https://example.com/btc-100k</link>
    <pubDate>Mon, 01 Jan 2024 12:00:00 GMT</pubDate>
    <description>BTC and ETH lead the market higher today.</description>
  </item>
  <item>
    <title>Solana validators vote on upgrade</title>
    <link>https://example.com/sol-vote</link>
    <pubDate>Tue, 02 Jan 2024 08:30:00 GMT</pubDate>
    <description><![CDATA[<p>Solana's <b>validators</b> are voting &amp; debating.</p>]]></description>
  </item>
</channel></rss>`;

const ATOM_SIMPLE = `<?xml version="1.0"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Atom Feed</title>
  <entry>
    <title>DeFi TVL passes $50B</title>
    <link href="https://example.com/defi-tvl"/>
    <updated>2024-01-03T10:00:00Z</updated>
    <summary>Total value locked across DeFi protocols.</summary>
  </entry>
</feed>`;

test('parseRss: extracts title, link, pubDate, description from RSS 2.0', () => {
  const items = parseRss(RSS_SIMPLE);
  assert.equal(items.length, 2);
  assert.equal(items[0].title, 'Bitcoin hits $100k as ETH rallies');
  assert.equal(items[0].link, 'https://example.com/btc-100k');
  assert.equal(items[0].publishedAt, '2024-01-01T12:00:00.000Z');
  assert.equal(items[0].description, 'BTC and ETH lead the market higher today.');
});

test('parseRss: handles CDATA + HTML entities in description', () => {
  const items = parseRss(RSS_SIMPLE);
  assert.equal(items[1].title, 'Solana validators vote on upgrade');
  assert.equal(items[1].description, "Solana's validators are voting & debating.");
});

test('parseRss: handles Atom feed (entry + link[href] + updated)', () => {
  const items = parseRss(ATOM_SIMPLE);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'DeFi TVL passes $50B');
  assert.equal(items[0].link, 'https://example.com/defi-tvl');
  assert.equal(items[0].publishedAt, '2024-01-03T10:00:00.000Z');
  assert.equal(items[0].description, 'Total value locked across DeFi protocols.');
});

test('parseRss: empty / malformed XML returns [] without throwing', () => {
  assert.deepEqual(parseRss(''), []);
  assert.deepEqual(parseRss(null), []);
  assert.deepEqual(parseRss('not xml at all'), []);
  assert.deepEqual(parseRss('<rss></rss>'), []);
  // Item without title is skipped
  assert.deepEqual(parseRss('<rss><item><link>x</link></item></rss>'), []);
});

test('htmlUnescape: named entities, numeric decimal, numeric hex', () => {
  assert.equal(htmlUnescape('a &amp; b &lt; c &gt; d'), 'a & b < c > d');
  assert.equal(htmlUnescape('&quot;hi&quot;'), '"hi"');
  assert.equal(htmlUnescape('it&#39;s'), "it's");
  assert.equal(htmlUnescape('it&#x27;s'), "it's");
  assert.equal(htmlUnescape('a&nbsp;b'), 'a b');
  assert.equal(htmlUnescape('&#65;&#66;&#67;'), 'ABC');
  assert.equal(htmlUnescape('&#x1F680;'), '\u{1F680}');
});

test('createNews: fetchAll with stub fetchImpl aggregates 2 sources + 1 error', async () => {
  const stubFetch = async (url) => {
    if (url.includes('coindesk')) {
      return { ok: true, status: 200, text: async () => RSS_SIMPLE };
    }
    if (url.includes('cointelegraph')) {
      return { ok: true, status: 200, text: async () => ATOM_SIMPLE };
    }
    if (url.includes('theblock')) {
      return { ok: false, status: 503, text: async () => '' };
    }
    throw new Error('connection refused');
  };
  const news = createNews({ fetchImpl: stubFetch, sources: NEWS_SOURCES });
  const result = await news.fetchAll();
  assert.equal(result.sourceCount, 4);
  assert.equal(result.itemCount, 3);
  assert.equal(result.items.length, 3);
  assert.deepEqual(
    result.items.map((x) => x.source).sort(),
    ['coindesk', 'coindesk', 'cointelegraph']
  );
  assert.equal(result.errors.length, 2);
  assert.deepEqual(
    result.errors.map((e) => e.source).sort(),
    ['decrypt', 'theblock']
  );
  assert.ok(result.fetchedAt);
});

test('createNews: fetchAll with all sources failing returns empty items + errors', async () => {
  const stubFetch = async () => { throw new Error('network down'); };
  const news = createNews({ fetchImpl: stubFetch });
  const result = await news.fetchAll();
  assert.equal(result.itemCount, 0);
  assert.equal(result.items.length, 0);
  assert.equal(result.errors.length, 4);
});

test('createNews: all sources succeed → errors absent (optional contract)', async () => {
  // Contract briefing §2: errors? is optional — absent when no source fails.
  // Locks the "absent when empty" pattern: if news.js ever switches to
  // `errors: []` always-present, this fails and flags the contract change.
  const stubFetch = async () => ({ ok: true, status: 200, text: async () => RSS_SIMPLE });
  const news = createNews({ fetchImpl: stubFetch });
  const result = await news.fetchAll();
  assert.equal(result.sourceCount, NEWS_SOURCES.length);
  assert.equal(result.itemCount, 8, '4 sources x 2 items each');
  assert.equal(result.items.length, 8);
  assert.equal(result.errors, undefined, 'errors field absent when no source fails');
});
