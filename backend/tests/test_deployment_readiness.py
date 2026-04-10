"""Deployment readiness smoke tests for supervisor-served frontend/backend routing."""

import os
import re
from pathlib import Path

import pytest
import requests


FRONTEND_BASE_URL = "http://127.0.0.1:3000"
BACKEND_BASE_URL = "http://127.0.0.1:8001"


def _resolve_public_app_url() -> str | None:
    env_value = os.environ.get("APP_URL")
    if env_value:
        return env_value.rstrip("/")

    supervisor_conf = Path("/etc/supervisor/conf.d/supervisord.conf")
    if not supervisor_conf.exists():
        return None

    content = supervisor_conf.read_text(encoding="utf-8")
    match = re.search(r'APP_URL="([^"]+)"', content)
    if match:
        return match.group(1).rstrip("/")

    return None


# Module: backend health endpoint availability
def test_backend_health_direct_success():
    response = requests.get(f"{BACKEND_BASE_URL}/api/health", timeout=10)

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "backend"
    assert payload["app"] == "miro-clone-mvp"


# Module: preview-host allowance for deployment host headers
def test_frontend_preview_host_header_allowed():
    response = requests.get(
        f"{FRONTEND_BASE_URL}/",
        headers={"Host": "preview.example.com"},
        timeout=10,
    )

    assert response.status_code == 200
    assert "<div id=\"root\"></div>" in response.text


# Module: frontend-to-backend API proxy integration via /api path
def test_api_health_via_public_route_returns_json():
    public_app_url = _resolve_public_app_url()
    if not public_app_url:
        pytest.skip("APP_URL unavailable; cannot validate public /api routing")

    response = requests.get(f"{public_app_url}/api/health", timeout=15)

    assert response.status_code == 200
    assert response.headers.get("content-type", "").startswith("application/json")
    payload = response.json()
    assert payload["status"] == "ok"
