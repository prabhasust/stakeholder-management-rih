"""`sdd-cloud logs F-NNN [--follow]`: a cloud execution's log while its stage runs (spec FR-42; the
part of task T043 the owner moved ahead on 9 Dec 2026, implementation-notes.md "Phase 3, pulled
ahead").

The job copies the stage log to its own output as it grows (progress.py, LogFollower). Cloud Run
sends that output to Cloud Logging, and a sink keeps it in the sdd-cloud log bucket in Australia
(terraform/logging.tf). This reads it back with `gcloud logging read`, which the owner already
uses, so no Google logging library is added (no new dependency, AGENTS.md).

Reading the log from the bucket after the run, `--execution`, `status` and `watch` stay in T043.
"""
from __future__ import annotations

import json
import re
import subprocess
import time

from sdd_cloud.lease import read_lease

# terraform/logging.tf: google_logging_project_bucket_config.sdd's bucket_id. A test checks they match.
LOG_BUCKET_ID = "sdd-cloud"
LOG_VIEW = "_AllLogs"
# PROPOSAL: how long --follow waits between reads.
FOLLOW_SECONDS = 15
# A run ID is F-NNN-<UTC yyyymmddThhmmss>-<4 hex> (plan section 5.1), so it says when the run was queued.
RUN_ID_TIME = re.compile(r"-(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})-")


class LogsRefused(Exception):
    """There is no log to read. The message says why."""


def logs(feature_id: str, store, region: str, project: str, read, follow: bool = False,
         sleep=time.sleep, out=print) -> str:
    """Print the feature's running execution's log lines with `out`, using `read` to run gcloud.
    With `follow`, keep reading the lines added since, until the stage ends. Returns the last line
    to print."""
    lease = read_lease(store, feature_id)
    if lease is None:
        raise LogsRefused(f"{feature_id} is not in the cloud. Its last stage's log came back with pull, "
                          f"in .sdd/logs/{feature_id}.log")
    execution, run_id = lease.data.get("execution"), lease.data["run_id"]
    if not execution:
        raise LogsRefused(f"{feature_id} is {lease.data['state']} (run {run_id}): no execution has started yet.")
    since = f'timestamp>="{run_queued_at(run_id)}"'
    while True:
        # The state is read before the lines, so the read after the stage ends takes its last lines.
        lease = read_lease(store, feature_id)
        state = lease.data["state"] if lease else "gone"
        entries = read(log_read_command(project, region, log_filter(lease.data if lease else {}, execution, since)))
        for entry in entries:
            out(entry_text(entry))
        if entries:
            since = f'timestamp>"{entries[-1]["timestamp"]}"'
        if state != "running":
            return f"{feature_id}: the stage has ended (lease {state}). Bring it back with: sdd-cloud pull {feature_id}"
        if not follow:
            return f"{feature_id} is still running (execution {execution}). Add --follow to keep reading."
        sleep(FOLLOW_SECONDS)


def run_queued_at(run_id: str) -> str:
    """The time in the run ID, as Cloud Logging writes times. No line of the run is older."""
    year, month, day, hour, minute, second = RUN_ID_TIME.search(run_id).groups()
    return f"{year}-{month}-{day}T{hour}:{minute}:{second}Z"


def log_filter(lease: dict, execution: str, since: str) -> str:
    """The execution's entries after `since`. Cloud Run's logging page lists the label as
    `execution_name`; job entries may carry it as `run.googleapis.com/execution_name`. Both are
    asked for. ASSUMPTION: not yet checked against a real execution's entries."""
    parts = ['resource.type="cloud_run_job"']
    if lease.get("job"):
        parts.append(f'resource.labels.job_name="{lease["job"]}"')
    parts.append(f'(labels."run.googleapis.com/execution_name"="{execution}" OR labels.execution_name="{execution}")')
    parts.append(since)
    return " AND ".join(parts)


def log_read_command(project: str, region: str, filter_text: str) -> list[str]:
    """gcloud logging read on the sdd-cloud bucket's view of all its logs, oldest first."""
    return ["gcloud", "logging", "read", filter_text, f"--project={project}", f"--bucket={LOG_BUCKET_ID}",
            f"--location={region}", f"--view={LOG_VIEW}", "--order=asc", "--format=json"]


def read_with_gcloud(command: list[str]) -> list[dict]:
    """Run one gcloud logging read and return its entries."""
    done = subprocess.run(command, capture_output=True, text=True)
    if done.returncode != 0:
        last_line = (done.stderr.strip().splitlines() or ["no error output"])[-1]
        raise LogsRefused(f"gcloud logging read failed: {last_line}")
    return entries_from(done.stdout)


def entries_from(printed: str) -> list[dict]:
    """gcloud prints a JSON list of entries, or nothing when none match."""
    return json.loads(printed) if printed.strip() else []


def entry_text(entry: dict) -> str:
    """The line the job printed. The job prints plain text; a structured entry shows its message."""
    if "textPayload" in entry:
        return entry["textPayload"].rstrip("\n")
    payload = entry.get("jsonPayload") or {}
    return str(payload.get("message", json.dumps(payload)))
