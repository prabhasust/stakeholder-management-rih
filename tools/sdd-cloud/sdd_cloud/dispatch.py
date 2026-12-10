"""The dispatcher: starts queued runs within the slot limits (spec FR-36 to FR-38, US-04; plan
section 12; tasks T037, T038).

It runs inline in `sdd-cloud run` and on a schedule in the `sdd-dispatch` job, so queued work starts
while the laptop is off. One pass:

1. Take the lock (`locks/dispatch.json`), so only one dispatcher acts at a time (FR-37). A lock
   left by a dispatcher that died is taken over once it expires.
2. Count the slots in use: the step jobs' running executions, as Cloud Run lists them, so a run
   started any other way (by hand with gcloud, say) counts too.
3. Check each `running` lease against its execution (FR-38). One that ended with no result becomes
   `failed`, with an event; one that ended after writing its result becomes `held`, for `pull`.
4. Start queue entries while a slot fits: the highest priority first, then the earliest queued
   (FR-36). A heavy run needs a heavy slot and a total slot; a light run needs a total slot. An
   entry whose run is no longer queued is removed.
5. Release the lock.
"""
from __future__ import annotations

import datetime as dt
import json
from dataclasses import dataclass, field

from sdd_cloud.backends.base import AlreadyExists, GenerationMismatch, NotFound, ObjectStore
from sdd_cloud.events import publish
from sdd_cloud.layout import queue_key, result_key
from sdd_cloud.lease import LeaseMoved, Lease, move_lease, read_lease

# The step jobs for each class, as terraform/jobs.tf names them (local.step_jobs).
STEP_JOBS = {"heavy": "sdd-step", "light": "sdd-step-light"}

LOCK_KEY = "locks/dispatch.json"
# PROPOSAL: far longer than a pass takes (seconds), so only a dispatcher that died leaves it.
LOCK_SECONDS = 600

QUEUE_PREFIX = "queue/"


@dataclass
class DispatchReport:
    """What one pass did, for the person or the job log."""
    started: list = field(default_factory=list)   # (feature, run ID, execution)
    waiting: list = field(default_factory=list)   # features still queued for want of a slot
    failed: list = field(default_factory=list)    # (feature, reason): leases marked failed
    held: list = field(default_factory=list)      # features whose execution ended after its result
    removed: list = field(default_factory=list)   # queue entries whose run was no longer queued
    errors: list = field(default_factory=list)
    locked_out: bool = False

    def text(self) -> str:
        if self.locked_out:
            return "another dispatcher is running, so this one started nothing. The next pass starts what is queued."
        lines = [f"{feature}: started run {run_id} as execution {execution}" for feature, run_id, execution in self.started]
        lines += [f"{feature}: queued, waiting for a free slot" for feature in self.waiting]
        lines += [f"{feature}: lease marked failed ({reason}). Give it back with: sdd-cloud lease break {feature}"
                  for feature, reason in self.failed]
        lines += [f"{feature}: its execution ended after writing its result. Bring it back with: sdd-cloud pull {feature}"
                  for feature in self.held]
        lines += [f"removed {key}: its run is no longer queued" for key in self.removed]
        lines += self.errors
        return "\n".join(lines) or "nothing queued"


def enqueue(store: ObjectStore, lease_data: dict) -> str:
    """Write the queue entry for a lease `run` just created. Returns its key."""
    queued_at = lease_data["updated_at"]
    entry = {"feature": lease_data["feature"], "run_id": lease_data["run_id"], "class": lease_data["class"],
             "priority": lease_data["priority"], "queued_at": queued_at}
    key = queue_key(lease_data["priority"], compact(queued_at), lease_data["run_id"])
    store.put_bytes(key, json.dumps(entry, sort_keys=True).encode())
    return key


def dispatch(store: ObjectStore, runner, slots: dict, now: dt.datetime | None = None,
             jobs: dict = STEP_JOBS) -> DispatchReport:
    """One pass of the dispatcher (steps 1 to 5 of the module docstring)."""
    now = now or dt.datetime.now(dt.timezone.utc)
    report = DispatchReport()
    lock = take_lock(store, now)
    if lock is None:
        report.locked_out = True
        return report
    try:
        listed = {job: runner.executions(job) for job in jobs.values()}
        in_use = {stage_class: count_running(listed[job]) for stage_class, job in jobs.items()}
        check_running_leases(store, runner, listed, report, now)
        start_queued(store, runner, slots, jobs, in_use, report, now)
    finally:
        release_lock(store, lock)
    return report


def take_lock(store: ObjectStore, now: dt.datetime) -> int | None:
    """The lock's generation, or None if a live dispatcher holds it."""
    data = json.dumps({"expires_at": (now + dt.timedelta(seconds=LOCK_SECONDS)).isoformat()}).encode()
    try:
        return store.create(LOCK_KEY, data)
    except AlreadyExists:
        pass
    try:
        held, generation = store.read(LOCK_KEY)
    except NotFound:
        return None   # released while we looked: the next pass takes it
    if dt.datetime.fromisoformat(json.loads(held)["expires_at"]) > now:
        return None
    try:
        return store.replace(LOCK_KEY, data, generation)   # it expired: its dispatcher died
    except GenerationMismatch:
        return None


def release_lock(store: ObjectStore, generation: int) -> None:
    try:
        store.delete(LOCK_KEY, generation)
    except (GenerationMismatch, NotFound):
        pass   # taken over after it expired; the new holder releases it


def count_running(executions: list) -> int:
    return sum(1 for execution in executions if execution["state"] == "running")


def check_running_leases(store: ObjectStore, runner, listed: dict, report: DispatchReport, now: dt.datetime) -> None:
    """Step 3, spec FR-38."""
    for lease in running_leases(store):
        job, execution = lease.data.get("job"), lease.data.get("execution")
        if not job or not execution:
            continue   # nothing to check it against
        if job not in listed:
            listed[job] = runner.executions(job)
        state = next((item["state"] for item in listed[job] if short_name(item["name"]) == execution), None)
        if state in (None, "running"):
            continue   # still running, or no longer listed, so nothing can be said
        feature, run_id = lease.data["feature"], lease.data["run_id"]
        try:
            if store.list(result_key(feature, run_id)):
                move_lease(store, lease, "held", now=iso(now))
                report.held.append(feature)
                continue
            reason = f"execution {execution} ended {state} with no result"
            move_lease(store, lease, "failed", now=iso(now), failed_reason=reason)
        except LeaseMoved:
            continue   # its job moved it as we looked
        publish(store, "lease-failed", feature, run_id, execution, {"reason": reason}, now=now)
        report.failed.append((feature, reason))


def running_leases(store: ObjectStore) -> list[Lease]:
    leases = []
    for key in store.list("features/"):
        if key.endswith("/lease.json"):
            lease = read_lease(store, key.split("/")[1])
            if lease and lease.data["state"] == "running":
                leases.append(lease)
    return leases


def start_queued(store: ObjectStore, runner, slots: dict, jobs: dict, in_use: dict, report: DispatchReport,
                 now: dt.datetime) -> None:
    """Step 4, spec FR-36."""
    for key, generation, entry in queue_entries(store):
        feature, run_id, stage_class = entry["feature"], entry["run_id"], entry["class"]
        lease = read_lease(store, feature)
        if lease is None or lease.data["run_id"] != run_id or lease.data["state"] != "queued":
            remove_entry(store, key, generation)
            report.removed.append(key)
            continue
        if not slot_fits(stage_class, in_use, slots):
            report.waiting.append(feature)
            continue
        job = jobs[stage_class]
        try:
            execution = short_name(runner.run(job, {"SDD_RUN_ID": run_id, "SDD_FEATURE": feature, "SDD_JOB_KIND": "step"}))
        except Exception as error:   # any Cloud Run refusal: keep the entry for the next pass
            report.errors.append(f"{feature}: Cloud Run did not start {job}: {error}")
            return
        in_use[stage_class] += 1
        try:
            move_lease(store, lease, "running", now=iso(now), execution=execution, job=job, attempt=1)
        except LeaseMoved:
            pass   # the job started first and moved the lease itself
        remove_entry(store, key, generation)
        report.started.append((feature, run_id, execution))


def queue_entries(store: ObjectStore) -> list[tuple[str, int, dict]]:
    """(key, generation, entry) for each entry: the highest priority first, then the earliest queued."""
    entries = []
    for key in store.list(QUEUE_PREFIX):
        try:
            data, generation = store.read(key)
        except NotFound:
            continue
        entries.append((key, generation, json.loads(data)))
    return sorted(entries, key=lambda item: (-item[2]["priority"], item[2]["queued_at"], item[2]["run_id"]))


def slot_fits(stage_class: str, in_use: dict, slots: dict) -> bool:
    if sum(in_use.values()) >= slots["total"]:
        return False
    return stage_class != "heavy" or in_use["heavy"] < slots["heavy"]


def remove_entry(store: ObjectStore, key: str, generation: int) -> None:
    try:
        store.delete(key, generation)
    except (GenerationMismatch, NotFound):
        pass   # another dispatcher removed it


def short_name(execution: str) -> str:
    """Cloud Run's full execution name ends with the short name the job sees (CLOUD_RUN_EXECUTION)."""
    return execution.rsplit("/", 1)[-1]


def compact(timestamp: str) -> str:
    """2026-12-10T10:42:00+00:00 -> 20261210T104200, for object keys."""
    return timestamp[:19].replace("-", "").replace(":", "")


def iso(now: dt.datetime) -> str:
    return now.isoformat(timespec="seconds")
