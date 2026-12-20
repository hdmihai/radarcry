"""Integration tests for research/__main__.py — full main() pipeline.

Covers Faza 10 Sesiunea 2 wiring: reading data/raw/news.json + data/latest.json,
running compute_social, writing data/research/social.json (or skipping when
news.json is missing).
"""
import json
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from research.__main__ import main


def _fresh_iso(days_ago=1):
    """ISO timestamp N days in the past (Z suffix) so the 7d window includes it."""
    dt = datetime.now(timezone.utc) - timedelta(days=days_ago)
    return dt.replace(microsecond=0).isoformat().replace('+00:00', 'Z')


LATEST = {
    "schemaVersion": "4.0.0",
    "discovery": {
        "rows": [{
            "key": "cg:bitcoin",
            "symbol": "BTC",
            "name": "Bitcoin",
            "change": {"d1": 1.0, "d7": 5.0, "d30": 10.0},
            "market": {"marketCap": 1_000_000_000_000, "volume24h": 30_000_000_000},
            "features": {},
        }]
    },
    "futures": {"rows": []},
    "derivatives": {"squeezeWatch": []},
}


def _write_fixtures(root, news=None):
    """Write data/latest.json (+ optional data/raw/news.json) under root."""
    d = Path(root) / "data"
    (d / "raw").mkdir(parents=True, exist_ok=True)
    (d / "latest.json").write_text(json.dumps(LATEST), encoding="utf-8")
    if news is not None:
        (d / "raw" / "news.json").write_text(json.dumps(news), encoding="utf-8")
    return d


def test_main_writes_social_when_news_present(tmp_path):
    news = {"items": [{
        "source": "test",
        "title": "Bitcoin rallies hard on ETF inflows",
        "link": "",
        "publishedAt": _fresh_iso(1),
        "description": "",
    }]}
    d = _write_fixtures(tmp_path, news)
    assert main(str(tmp_path)) == 0
    social_path = d / "research" / "social.json"
    assert social_path.exists(), "social.json should be written"
    data = json.loads(social_path.read_text(encoding="utf-8"))
    assert "meta" in data and "symbols" in data
    assert "BTC" in data["symbols"]
    btc = data["symbols"]["BTC"]
    assert btc["mentions7d"] == 1
    assert btc["sentimentScore"] > 0, "positive news should score > 0"
    assert data["meta"]["newsCount"] == 1


def test_main_skips_social_when_news_missing(tmp_path):
    d = _write_fixtures(tmp_path, news=None)
    assert main(str(tmp_path)) == 0
    assert not (d / "research" / "social.json").exists(), \
        "social.json should NOT be written when news.json is absent"
    # momentum + liquidity still written
    assert (d / "research" / "momentum.json").exists()
    assert (d / "research" / "liquidity.json").exists()


def test_main_writes_social_with_empty_news(tmp_path):
    d = _write_fixtures(tmp_path, {"items": []})
    assert main(str(tmp_path)) == 0
    social_path = d / "research" / "social.json"
    assert social_path.exists()
    data = json.loads(social_path.read_text(encoding="utf-8"))
    assert "BTC" in data["symbols"]
    btc = data["symbols"]["BTC"]
    assert btc["mentions7d"] == 0
    assert btc["narrativeMomentumScore"] == 0.0
    assert data["meta"]["newsCount"] == 0
