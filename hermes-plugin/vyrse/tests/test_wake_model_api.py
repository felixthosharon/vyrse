"""/wake-model sends the config's tuning too: VYRSE now listens for the wake word itself (PC and phone)."""
import importlib.util
from pathlib import Path

import pytest

PLUGIN = Path(__file__).resolve().parents[1]


@pytest.fixture()
def api():
    spec = importlib.util.spec_from_file_location("vyrse_plugin_api_wake_test", PLUGIN / "dashboard" / "plugin_api.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_defaults_match_the_python_engine(api):
    assert api._wake_options({}) == {"consecutive_frames": 2, "refractory_seconds": 0.7}


def test_config_tuning_is_passed_on(api):
    assert api._wake_options({"threshold": "0.8", "consecutive_frames": 3, "refractory_seconds": 1}) == {
        "threshold": 0.8,
        "consecutive_frames": 3,
        "refractory_seconds": 1.0,
    }


def test_bad_values_are_ignored(api):
    assert "threshold" not in api._wake_options({"threshold": "loud"})
