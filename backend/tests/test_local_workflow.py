"""Run directly in a fresh process. The database is temporary."""
import os
import sys
import subprocess
import secrets
import tempfile
from pathlib import Path
from fastapi.testclient import TestClient


def run(directory):
    os.environ["DATABASE_URL"] = f"sqlite:///{directory}/lab.db"
    os.environ["SECRET_KEY"] = secrets.token_hex(32)
    from app.main import app
    from app.db import engine
    with TestClient(app) as client:
        prefix = "/api/v1"
        account = dict(email="review@example.org", full_name="Test Analyst", password=secrets.token_hex(14))
        assert client.get(prefix + "/assets").status_code == 401
        assert client.post(prefix + "/auth/register", json=dict(account, role="admin")).status_code == 400
        assert client.post(prefix + "/auth/register", json=account).status_code == 200
        assert client.post(prefix + "/auth/register", json=account).status_code == 409
        result = client.post(prefix + "/auth/login", data=dict(username=account["email"], password=account["password"]))
        client.headers["Authorization"] = "Bearer " + result.json()["access_token"]
        assert client.get(prefix + "/reports/risk-compliance").status_code == 403
        assert client.get(prefix + "/audit/logs").status_code == 403
        asset = client.post(prefix + "/assets", json=dict(name="Example", asset_type="Database", owner="QA")).json()
        risk = dict(title="Review", owner="QA", asset_id=asset["id"], likelihood=5, impact=4)
        assert client.post(prefix + "/risks", json=dict(risk, likelihood=0)).status_code == 422
        assert client.post(prefix + "/risks", json=risk).json()["score"] == 20
        assert client.get(prefix + "/dashboard/summary").json()["risks"]["critical"] == 1
        assert len(client.get(prefix + "/audit/my-activity").json()) == 2
    engine.dispose()


def test_local_workflow():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    env = os.environ.copy()
    env["PYTHONPATH"] = root + os.pathsep + env.get("PYTHONPATH", "")
    subprocess.run([sys.executable, os.path.abspath(__file__)], cwd=root, env=env, check=True)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as directory:
        run(Path(directory))
    print("RiskLens workflow passed")
