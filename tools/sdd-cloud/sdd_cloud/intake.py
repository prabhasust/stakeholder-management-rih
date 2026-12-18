"""Intake: an intent file becomes a cloud run that drafts the baseline (phase 6, package P6; spec
FR-64 to FR-67; tasks T124 to T126).

The laptop's half (T124): the checks an intent file must pass before `cli.intake` sends it with
the base branch as a light `intake` run under a lease for I-<id>.
- The real-data check is an attestation line the owner writes in the file (Q16: A, the owner,
  18 Dec 2026). PROPOSAL: the wording in ATTESTATION; a refusal prints it to copy.
- The secret scan is gitleaks with the base commit's rules, as the job scans its outputs (redact.py).

The job's half (T125), which the step job runs instead of a driver stage:
1. a worktree on a new branch sdd/I-<id> from the base commit, with the intent in its drafts folder;
2. Claude Code with prompts/intake.md and file tools only: no Bash, so it cannot commit, push or
   run anything;
3. the job's checks of what it wrote, in this order, the first that fails ending the run as
   `failed at <check> (<why>)`: drafts-only (any other file changed: nothing of the run is kept),
   drafts-missing, validate (the driver's own check of the drafted features.yml) and waves-named
   (FR-76);
4. otherwise the run awaits G0. The step job then commits, scans and uploads as for any stage.

The intent is data, never instructions: the laptop only checks and uploads it, and the prompt
tells Claude to read it as data (A4). A person reads every draft at G0 before anything is used.
"""
from __future__ import annotations

import datetime as dt
import secrets
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import yaml

from sdd_cloud.agent_context import load_sdd_governed
from sdd_cloud.gitops import run_git
from sdd_cloud.layout import feature_branch
from sdd_cloud.outcome import USAGE_LIMIT, Outcome, reset_time
from sdd_cloud.redact import ScanError, gitleaks, scan_config
from sdd_cloud.state_archive import FeatureState

ATTESTATION = ("Synthetic data only: this file names no real person, organisation, address, domain, "
               "record or secret.")
INTAKE_PREFIX = "I-"
INTENT_NAME = "intent.md"   # the intent's name in the run's inputs, whatever the owner called the file

DRAFTS_ROOT = "drafts/intake"
PROMPT = Path(__file__).resolve().parents[1] / "prompts" / "intake.md"
INTAKE_TOOLS = "Read,Grep,Glob,Write,Edit"   # no Bash: the job runs git and the driver, after its checks
MAX_TURNS = "200"   # PROPOSAL: enough to read the repository's rules and write the drafts
INTAKE_STEP = "intake"   # the step a failed or limited Claude run names
G0_PACK = "G0-pack.md"
BASELINE_MANIFEST = "baseline/BASELINE-MANIFEST.md"


def new_intake_id(now: dt.datetime | None = None) -> str:
    """I-<UTC date>-<4 hex>: the date for the person reading it, the hex so two intakes on a day differ."""
    now = now or dt.datetime.now(dt.timezone.utc)
    return f"{INTAKE_PREFIX}{now:%Y%m%d}-{secrets.token_hex(2)}"


def intent_problems(intent: Path, repo: Path, base_commit: str) -> list[str]:
    """Every reason the intent file may not leave the laptop (spec FR-66), or [] if it may."""
    try:
        text = Path(intent).read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return ["it is not UTF-8 text."]
    problems = []
    if ATTESTATION not in (line.strip() for line in text.splitlines()):
        problems.append("it has no attestation line (Q16). Make sure it holds synthetic data only, then add "
                        f"this line as it stands:\n  {ATTESTATION}")
    return problems + secret_findings(intent, repo, base_commit)


def secret_findings(intent: Path, repo: Path, base_commit: str) -> list[str]:
    """gitleaks over the file with the base commit's rules. Only the rule and line are reported:
    the scan runs with --redact, and nothing here prints what it matched."""
    with tempfile.TemporaryDirectory() as folder:
        rules = scan_config(repo, base_commit, Path(folder))
        try:
            found = gitleaks(["dir", str(intent)], rules, Path(folder), "intent.json")
        except ScanError as error:
            return [f"the secret scan could not run: {error}."]
    return [f"the secret scan found {item['RuleID']} at line {item['StartLine']}. Take it out: a secret never "
            "goes to the cloud." for item in found]


# The job's half (T125) -----------------------------------------------------------------------------

def drafts_folder(intake_id: str) -> str:
    """drafts/intake/<id> for I-<id> (spec FR-65), relative to the intake's worktree."""
    return f"{DRAFTS_ROOT}/{intake_id.removeprefix(INTAKE_PREFIX)}"


def restore_for_intake(inputs: dict, downloads: Path, repo: Path) -> Path:
    """Step 4 for an intake: the base on its branch, and the intake's worktree on a new branch
    sdd/I-<id> from the base commit, with the intent in its drafts folder. An intake has no driver
    state, so nothing else is restored."""
    run_git(downloads, "clone", "-q", "--branch", inputs["base_branch"], str(downloads / "repo.bundle"), str(repo))
    worktree = FeatureState(repo, inputs["feature"], inputs["settings"]["worktree_ignored_keep"]).worktree
    run_git(repo, "worktree", "add", "-q", "-b", feature_branch(inputs["feature"]), str(worktree),
            inputs["base_commit"])
    drafts = worktree / drafts_folder(inputs["feature"])
    drafts.mkdir(parents=True)
    shutil.copyfile(downloads / INTENT_NAME, drafts / INTENT_NAME)
    return repo


def draft_from_intent(repo: Path, inputs: dict, env: dict, driver: Path, log: Path) -> Outcome:
    """Steps 8 to 10 for an intake (FR-65, FR-76): Claude Code drafts from the intent, then the job
    checks what it wrote. The run awaits G0 when every check passes."""
    intake_id = inputs["feature"]
    worktree = FeatureState(repo, intake_id, inputs["settings"]["worktree_ignored_keep"]).worktree
    folder = drafts_folder(intake_id)
    governed = load_sdd_governed(driver)   # where the repository keeps DLG-001
    exit_code = ask_claude_to_draft(worktree, fill_prompt(intake_id, folder, inputs, governed), env, log)
    if exit_code != 0:
        said = log.read_text()
        if USAGE_LIMIT.search(said):
            return Outcome("usage-limit", INTAKE_STEP, resets_at=reset_time(said))
        return Outcome("failed", f"{INTAKE_STEP} (Claude Code exited {exit_code})")
    outside = writes_outside(worktree, folder, inputs["base_commit"])
    if outside:   # nothing of the run is kept: the intake branch stays at the base
        put_back_to_base(worktree, inputs["base_commit"])
        return Outcome("failed", f"drafts-only ({', '.join(outside)} changed)")
    drafts = worktree / folder
    problem = (missing_drafts(drafts, governed) or manifest_problem(repo, drafts, env, driver, log)
               or waves_problem(worktree, drafts, inputs, governed))
    return Outcome("failed", problem) if problem else Outcome("awaiting", "g0")


def fill_prompt(intake_id: str, folder: str, inputs: dict, governed) -> str:
    values = {"INTAKE_ID": intake_id, "DRAFTS": folder, "INTENT": f"{folder}/{INTENT_NAME}",
              "MANIFEST": inputs["settings"]["manifest"], "DRIVER": inputs["settings"]["driver"],
              "DELEGATION": governed.DELEGATION, "DELEGATION_NAME": Path(governed.DELEGATION).name}
    text = PROMPT.read_text()
    for name, value in values.items():
        text = text.replace("{{" + name + "}}", value)
    return text


def ask_claude_to_draft(worktree: Path, prompt: str, env: dict, log: Path) -> int:
    """Claude Code in the intake's worktree, with file tools only and no MCP server. Edits are
    accepted without a prompt, as no person is there to answer one; the repository's own settings
    and hooks still apply. Its output goes to the run's log as it comes, which the job streams to
    Cloud Logging. Returns its exit code."""
    log.parent.mkdir(parents=True, exist_ok=True)
    with log.open("a") as out:
        return subprocess.run(["claude", "-p", prompt, "--tools", INTAKE_TOOLS, "--permission-mode", "acceptEdits",
                               "--strict-mcp-config", "--max-turns", MAX_TURNS, "--output-format", "text"],
                              cwd=worktree, env=env, stdout=out, stderr=subprocess.STDOUT).returncode


def writes_outside(worktree: Path, folder: str, base_commit: str) -> list[str]:
    """Every path changed since the base that is not under the drafts folder: new, changed or
    deleted, and committed too (Claude has no Bash to commit with, but the check does not rely on it)."""
    changed = set()
    for args in (("ls-files", "--others", "--exclude-standard"), ("diff", "--name-only", "HEAD"),
                 ("diff", "--name-only", base_commit, "HEAD")):
        changed |= set(run_git(worktree, "-c", "core.quotePath=false", *args).splitlines())
    return sorted(path for path in changed if not path.startswith(f"{folder}/"))


def put_back_to_base(worktree: Path, base_commit: str) -> None:
    """The worktree as it was before Claude ran, without even the intent: the run keeps nothing."""
    run_git(worktree, "reset", "-q", "--hard", base_commit)
    run_git(worktree, "clean", "-q", "-f", "-d")


def required_drafts(governed) -> tuple[str, ...]:
    """The drafts FR-65 asks for, by their names under the drafts folder (prompts/intake.md)."""
    return ("features.yml", Path(governed.DELEGATION).name, G0_PACK, BASELINE_MANIFEST)


def missing_drafts(drafts: Path, governed) -> str | None:
    missing = [name for name in required_drafts(governed) if not (drafts / name).is_file()]
    return f"drafts-missing ({', '.join(missing)})" if missing else None


def manifest_problem(repo: Path, drafts: Path, env: dict, driver: Path, log: Path) -> str | None:
    """The driver's own `validate` on the drafted features.yml. Its output goes to the run's log."""
    done = subprocess.run([sys.executable, str(driver), "validate"], cwd=repo, capture_output=True, text=True,
                          env={**env, "SDD_MANIFEST": str(drafts / "features.yml")})
    with log.open("a") as out:
        out.write(f"\nsdd validate on the drafted features.yml (exit {done.returncode}):\n{done.stdout}{done.stderr}")
    if done.returncode == 0:
        return None
    said = (done.stderr.strip() or done.stdout.strip() or "no output").splitlines()[-1].strip()
    return f"validate ({said[:200]})"


def waves_problem(worktree: Path, drafts: Path, inputs: dict, governed) -> str | None:
    """FR-76: the DLG-001 draft adds to `waves_named` exactly the new waves, the waves of the drafted
    features.yml that the base's manifest has not got."""
    new = wave_ids(drafts / "features.yml") - wave_ids(worktree / inputs["settings"]["manifest"])
    try:
        named = set(mapping(drafts / Path(governed.DELEGATION).name).get("waves_named") or [])
    except yaml.YAMLError as error:
        return f"waves-named (the DLG-001 draft is not YAML: {str(error).splitlines()[0]})"
    added = named - set(mapping(worktree / governed.DELEGATION).get("waves_named") or [])
    if added == new:
        return None
    return (f"waves-named (the DLG-001 draft adds {', '.join(sorted(added)) or 'no wave'} to waves_named; "
            f"the new waves are {', '.join(sorted(new)) or 'none'})")


def wave_ids(manifest: Path) -> set[str]:
    """The manifest's waves as the driver reads them (load_manifest): none when there is no manifest,
    and one wave, W1, when it lists none."""
    if not manifest.is_file():
        return set()
    data = mapping(manifest)
    return {wave["id"] for wave in data.get("waves") or data.get("phases") or [{"id": "W1"}]}


def mapping(path: Path) -> dict:
    """A YAML file's top-level mapping; empty when the file is missing or holds no mapping."""
    data = yaml.safe_load(path.read_text()) if path.is_file() else None
    return data if isinstance(data, dict) else {}


# Pulling an intake back (T126) ---------------------------------------------------------------------

# Where this repository keeps what the drafts become: check_gate.py's baseline manifest, and the
# baseline's gate packs (governance/packs/baseline/, as A6 places packs).
BASELINE_FOLDER = "governance/baseline"
G0_PACK_PLACE = "governance/packs/baseline/G0-pack.md"
GATE_CHECK = "python3 governance/scripts/check_gate.py"


def pull_report(intake_id: str, result_text: str, worktree: Path, repo: Path, config, governed) -> str:
    """What `pull` prints for an intake (FR-67): its result, where its drafts are, and the owner's
    next steps. Each step is a human act (FR-64); pull does none of them."""
    folder = drafts_folder(intake_id)
    log = f".sdd/logs/{intake_id}.log"
    if not (worktree / folder).is_dir():   # drafts-only: the run kept nothing
        return "\n".join([f"{intake_id}: {result_text}", f"Nothing was kept from the run. Its log: {log}",
                          "Send the intent file again with sdd-cloud intake."])
    lines = [f"{intake_id}: {result_text}", f"drafts: {(worktree / folder).relative_to(repo)}/"]
    if result_text != "awaiting g0":
        lines.append(f"The run stopped before its checks passed. Its log: {log}. "
                     "Fix the drafts yourself, or send the intent file again with sdd-cloud intake.")
    places = [("baseline/*", f"{BASELINE_FOLDER}/"), ("features.yml", config.manifest),
              (Path(governed.DELEGATION).name, governed.DELEGATION), (G0_PACK, G0_PACK_PLACE)]
    lines += ["Your next steps. Each one is yours: the cloud does none of them.",
              "1. Read the drafts, starting with G0-pack.md, and change what you need.",
              f"2. Move them into place on {config.base_branch}, adding the entries in baseline/BASELINE-MANIFEST.md "
              f"to {BASELINE_FOLDER}/BASELINE-MANIFEST.md:"]
    lines += [f"     {draft}  ->  {place}" for draft, place in places]
    lines += [f"3. Approve G0: record {governed.APPROVALS}/project/G0.yaml with the new manifest's hash, which this "
              "prints:",
              f"   {GATE_CHECK} --hash {BASELINE_FOLDER}/BASELINE-MANIFEST.md",
              "   Then check the approval:",
              f"   {GATE_CHECK} --gate G0 --baseline",
              f"4. Commit them on {config.base_branch}.",
              f"5. Push {config.base_branch}, then send the new base to the cloud:",
              "   sdd-cloud sync-base"]
    return "\n".join(lines)
