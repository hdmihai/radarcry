"""Faza 8a — daily features close the 3 historical gaps in momentum."""
import pytest
from research.momentum import compute_momentum


def _row(symbol, d7=None, features=None):
    r = {"symbol": symbol, "market": {"change": {"h24": None, "d7": d7, "d30": None}}}
    if features is not None:
        r["features"] = features
    return r


def test_features_close_3_gaps():
    r = _row("X", d7=5.0, features={"close": 120.0, "low20": 100.0, "higherLows": 3, "volAccel": 1.2})
    out = compute_momentum([r])
    f = out["X"]
    assert f["gainFrom20dLow"] == pytest.approx(20.0)
    assert f["risingLows"] == 3
    assert f["volumeTrendUp"] == pytest.approx(1.2)
    assert "gainFrom20dLow" not in f["gaps"]
    assert "risingLows" not in f["gaps"]
    assert "volumeTrendUp" not in f["gaps"]
    assert "openInterestChange14d" in f["gaps"]


def test_no_features_keeps_3_gaps():
    r = _row("Y", d7=1.0)
    out = compute_momentum([r])
    f = out["Y"]
    assert f["gainFrom20dLow"] is None
    assert f["risingLows"] is None
    assert f["volumeTrendUp"] is None
    assert "gainFrom20dLow" in f["gaps"]
    assert "risingLows" in f["gaps"]
    assert "volumeTrendUp" in f["gaps"]
    assert "openInterestChange14d" in f["gaps"]


def test_partial_features_fill_only_available_gaps():
    r = _row("Z", d7=2.0, features={"higherLows": 1})
    out = compute_momentum([r])
    f = out["Z"]
    assert f["risingLows"] == 1
    assert "risingLows" not in f["gaps"]
    assert "gainFrom20dLow" in f["gaps"]
    assert "volumeTrendUp" in f["gaps"]


def test_zero_high_lows_is_a_value_not_a_gap():
    r = _row("W", d7=3.0, features={"close": 100.0, "low20": 90.0, "higherLows": 0, "volAccel": 0.8})
    out = compute_momentum([r])
    f = out["W"]
    assert f["risingLows"] == 0
    assert "risingLows" not in f["gaps"]
    assert f["volumeTrendUp"] == pytest.approx(0.8)


def test_zero_or_negative_low_20_keeps_gap():
    r = _row("V", d7=1.0, features={"close": 100.0, "low20": 0, "higherLows": 2, "volAccel": 1.0})
    out = compute_momentum([r])
    f = out["V"]
    assert f["gainFrom20dLow"] is None
    assert "gainFrom20dLow" in f["gaps"]
