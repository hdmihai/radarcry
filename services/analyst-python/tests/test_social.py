"""Tests for research/social.py — VADER + crypto lexicon + aggregation."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from research.social import compute_social, _matcher

NOW_MS = 1735689600000  # 2025-01-01T00:00:00Z


def _it(title, published, desc=''):
    return {'source': 'test', 'title': title, 'link': '', 'publishedAt': published, 'description': desc}


def test_matcher_cashtag():
    m = _matcher('BTC')
    assert m('$BTC rallies')
    assert m('$btc is up')
    assert not m('Bitcoin rallies')


def test_matcher_bare_uppercase():
    m = _matcher('BTC')
    assert m('BTC hits $100k')
    assert not m('btc hits 100k')


def test_matcher_short_symbol_requires_cashtag():
    m = _matcher('AI')
    assert m('$AI trending')
    assert not m('AI trending')


def test_matcher_name_phrase():
    m = _matcher('ETH', 'Ethereum')
    assert m('Ethereum upgrades')
    assert m('ETH rallies')
    assert m('$eth pumps')


def test_compute_social_positive():
    items = [
        _it('Bitcoin rallies to new highs on ETF inflows', '2024-12-31T00:00:00Z'),
        _it('$BTC great performance today', '2024-12-30T00:00:00Z'),
    ]
    result = compute_social(items, [{'symbol': 'BTC', 'name': 'Bitcoin'}], now_ms=NOW_MS)
    assert 'BTC' in result
    assert result['BTC']['mentions7d'] == 2
    assert result['BTC']['sentimentScore'] > 0.3


def test_compute_social_negative():
    items = [_it('Bitcoin crashes hard, massive losses', '2024-12-31T00:00:00Z')]
    result = compute_social(items, [{'symbol': 'BTC', 'name': 'Bitcoin'}], now_ms=NOW_MS)
    assert result['BTC']['sentimentScore'] < -0.3


def test_compute_social_empty_news():
    result = compute_social([], [{'symbol': 'BTC', 'name': 'Bitcoin'}], now_ms=NOW_MS)
    assert result['BTC']['mentions7d'] == 0
    assert result['BTC']['narrativeMomentumScore'] == 0.0


def test_compute_social_7d_vs_30d():
    items = [
        _it('$BTC recent mention', '2024-12-31T00:00:00Z'),
        _it('$BTC older mention', '2024-12-22T00:00:00Z'),
    ]
    result = compute_social(items, [{'symbol': 'BTC', 'name': 'Bitcoin'}], now_ms=NOW_MS)
    assert result['BTC']['mentions7d'] == 1
    assert result['BTC']['mentions30d'] == 2


def test_compute_social_no_matches():
    items = [_it('Ethereum upgrades to PoS', '2024-12-31T00:00:00Z')]
    result = compute_social(items, [{'symbol': 'BTC', 'name': 'Bitcoin'}], now_ms=NOW_MS)
    assert result['BTC']['mentions7d'] == 0
    assert result['BTC']['narrativeMomentumScore'] == 0.0
