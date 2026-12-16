"""Loads layouts.json (exported from src/map/scenes/*.ts, three.js local coords)."""
import json
import os

_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'layouts.json')


def load():
    with open(_PATH) as f:
        return json.load(f)
