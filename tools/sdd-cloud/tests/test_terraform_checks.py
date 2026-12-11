"""Tests for the Terraform checks that terraform test cannot make (spec FR-12, NFR-05; tasks T013).

- No secret value can reach the Terraform state, so no file creates a secret version (FR-12).
- After an apply, check_locations.py lists every created resource's location and fails on anything
  outside Australia (NFR-05). It reads `terraform show -json`; the fixtures are synthetic.
"""
import json
import subprocess
import sys

import pytest
from conftest import FIXTURES
from driver import REPO_ROOT

TERRAFORM = REPO_ROOT / "tools" / "sdd-cloud" / "terraform"
CHECK_LOCATIONS = TERRAFORM / "tests" / "check_locations.py"


def test_fr12_no_terraform_file_creates_a_secret_version():
    files = sorted(TERRAFORM.glob("*.tf"))

    assert files, "no Terraform configuration yet"
    for path in files:
        assert "google_secret_manager_secret_version" not in path.read_text(), path.name


def test_q6_no_terraform_file_makes_a_push_notification():
    # Spec Q6, FR-44, ADR-SDDC-09: no Pub/Sub topic, alert policy or notification channel (tasks
    # T046). This states a property the configuration already has, so it passed from the start.
    for path in sorted(TERRAFORM.glob("*.tf")):
        text = path.read_text()
        for kind in ("google_pubsub_", "google_monitoring_alert_policy", "google_monitoring_notification_channel"):
            assert kind not in text, f"{path.name} makes a {kind} resource"


def run_check(tmp_path, show):
    state = tmp_path / "show.json"
    state.write_text(json.dumps(show))
    return subprocess.run([sys.executable, str(CHECK_LOCATIONS), str(state)], capture_output=True, text=True)


def show_fixture(name):
    return json.loads((FIXTURES / f"terraform-show-{name}.json").read_text())


def test_nfr05_a_state_with_every_location_in_australia_passes_and_lists_them(tmp_path):
    result = run_check(tmp_path, show_fixture("australia"))

    assert result.returncode == 0, result.stdout + result.stderr
    assert "google_storage_bucket.state: AUSTRALIA-SOUTHEAST1" in result.stdout
    assert "google_secret_manager_secret.credential[0]: australia-southeast1, australia-southeast2" in result.stdout
    assert "google_service_account.agent: no location (global by nature)" in result.stdout


@pytest.mark.parametrize("name, problem", [
    ("outside", "google_storage_bucket.state is in US (outside Australia)"),
    ("secret-auto", "google_secret_manager_secret.credential[0] has no location"),
])
def test_nfr05_a_location_outside_australia_or_missing_fails(tmp_path, name, problem):
    result = run_check(tmp_path, show_fixture(name))

    assert result.returncode == 1
    assert problem in result.stdout

def test_nfr05_a_build_trigger_with_no_location_fails(tmp_path):
    # T055: a Cloud Build trigger with no location is a global one, whose builds may run outside Australia.
    state = {"values": {"root_module": {"resources": [
        {"address": "google_cloudbuild_trigger.image[0]", "mode": "managed", "type": "google_cloudbuild_trigger",
         "values": {"name": "sdd-cloud-image", "filename": "tools/sdd-cloud/image/cloudbuild.yaml"}}]}}}

    result = run_check(tmp_path, state)

    assert result.returncode == 1
    assert "google_cloudbuild_trigger.image[0] has no location" in result.stdout
