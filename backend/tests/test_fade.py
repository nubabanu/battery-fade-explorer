# SPDX-License-Identifier: Apache-2.0
# Copyright (c) 2026 Zuhal Karadavut

import pytest

from app.fade import (
    Line,
    Quadratic,
    crossing,
    predict,
    quadratic_crossing,
    quadratic_history,
    recent_trend,
    whole_history,
)


def straight_fade(start: float, loss_per_discharge: float, count: int) -> list[float]:
    return [start - loss_per_discharge * number for number in range(1, count + 1)]


def test_whole_history_recovers_a_straight_line():
    line = whole_history(straight_fade(2.0, 0.004, 40))
    assert line.slope == pytest.approx(-0.004)
    assert line.intercept == pytest.approx(2.0)


def test_recent_trend_recovers_a_straight_line():
    line = recent_trend(straight_fade(2.0, 0.004, 40))
    assert line.slope == pytest.approx(-0.004)
    assert line.intercept == pytest.approx(2.0)


def test_recent_trend_follows_the_latest_slope_when_fade_speeds_up():
    slow = straight_fade(2.0, 0.001, 40)
    fast = [slow[-1] - 0.01 * step for step in range(1, 31)]
    capacity = slow + fast
    assert recent_trend(capacity).slope == pytest.approx(-0.01)
    assert whole_history(capacity).slope > -0.01  # the early, slow part holds it back


def test_recent_trend_ignores_a_recovery_jump():
    capacity = straight_fade(2.0, 0.004, 30)
    capacity[20] += 0.15  # one discharge after a rest reads far too high
    assert recent_trend(capacity).slope == pytest.approx(-0.004, abs=0.0005)
    assert abs(whole_history(capacity).slope + 0.004) > abs(recent_trend(capacity).slope + 0.004)


def test_crossing_is_the_first_discharge_at_or_below_the_threshold():
    line = Line(intercept=2.0, slope=-0.004)
    assert crossing(line, threshold=1.6, after=40) == 100
    assert crossing(line, threshold=1.601, after=40) == 100
    assert crossing(line, threshold=1.599, after=40) == 101


def test_crossing_is_never_in_the_known_past():
    line = Line(intercept=2.0, slope=-0.004)
    assert crossing(line, threshold=1.9, after=40) == 41


def test_crossing_is_none_when_the_line_does_not_fall():
    assert crossing(Line(intercept=2.0, slope=0.0), threshold=1.6, after=10) is None
    assert crossing(Line(intercept=2.0, slope=0.001), threshold=1.6, after=10) is None


def test_quadratic_history_recovers_a_parabola():
    capacity = [1.8 - 0.002 * number - 0.00005 * number * number for number in range(1, 41)]
    curve = quadratic_history(capacity)
    assert curve.intercept == pytest.approx(1.8)
    assert curve.slope == pytest.approx(-0.002)
    assert curve.curvature == pytest.approx(-0.00005)


def test_quadratic_crossing_is_the_first_discharge_inside_an_upward_dip():
    # 0.01 * (n - 50)^2 + 1.0, which is at or below 1.5 from discharge 43.
    curve = Quadratic(intercept=26.0, slope=-1.0, curvature=0.01)
    assert quadratic_crossing(curve, threshold=1.5, after=30) == 43


def test_quadratic_crossing_follows_a_downward_curve():
    # 2 - 0.0002 * n^2 is at or below 1.6 from discharge 45.
    curve = Quadratic(intercept=2.0, slope=0.0, curvature=-0.0002)
    assert quadratic_crossing(curve, threshold=1.6, after=10) == 45


def test_quadratic_crossing_handles_a_downward_curve_always_below_the_threshold():
    curve = Quadratic(intercept=1.0, slope=0.0, curvature=-0.001)
    assert curve.at(11) <= 1.6
    assert quadratic_crossing(curve, threshold=1.6, after=10) == 11


def test_quadratic_crossing_continues_past_a_rounded_root_on_a_downward_curve():
    # The exact root is 45, where float arithmetic leaves curve.at(45) just above 1.6.
    curve = Quadratic(intercept=2.095, slope=-0.002, curvature=-0.0002)
    assert curve.at(45) > 1.6
    assert curve.at(46) <= 1.6
    assert quadratic_crossing(curve, threshold=1.6, after=30) == 46


def test_quadratic_crossing_is_none_when_the_curve_stays_above_the_threshold():
    curve = Quadratic(intercept=2.0, slope=0.0, curvature=0.001)
    assert quadratic_crossing(curve, threshold=1.6, after=10) is None


def test_quadratic_crossing_is_none_when_the_dip_is_already_in_the_past():
    curve = Quadratic(intercept=26.0, slope=-1.0, curvature=0.01)
    assert quadratic_crossing(curve, threshold=1.5, after=80) is None


def test_quadratic_crossing_of_a_flat_curve_matches_the_straight_line():
    curve = Quadratic(intercept=2.0, slope=-0.004, curvature=0.0)
    assert quadratic_crossing(curve, threshold=1.6, after=40) == crossing(Line(2.0, -0.004), 1.6, 40)


def test_predict_is_exact_on_a_straight_fade():
    capacity = straight_fade(2.0, 0.004, 150)
    predictions = predict(capacity, known=40, threshold=1.6, measured_end_of_life=100)
    assert [item.method for item in predictions] == ["whole_history", "recent_trend"]
    for item in predictions:
        assert item.predicted_end_of_life == 100
        assert item.error == 0


def test_predict_uses_only_the_known_discharges():
    known_part = straight_fade(2.0, 0.004, 40)
    same = predict(known_part + [0.0] * 60, known=40, threshold=1.6, measured_end_of_life=100)
    other = predict(known_part + [5.0] * 60, known=40, threshold=1.6, measured_end_of_life=100)
    assert [item.predicted_end_of_life for item in same] == [item.predicted_end_of_life for item in other]


def test_predict_reports_no_forecast_for_a_flat_cell():
    predictions = predict([2.0] * 50, known=40, threshold=1.6, measured_end_of_life=None)
    assert all(item.predicted_end_of_life is None and item.error is None for item in predictions)


@pytest.mark.parametrize("known", [0, 9, 51])
def test_predict_rejects_a_known_count_outside_the_data(known):
    with pytest.raises(ValueError):
        predict([2.0] * 50, known=known, threshold=1.6, measured_end_of_life=None)
