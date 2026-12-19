"""The owner's two acts per wave (phase 7, package P19; spec FR-85, FR-86, FR-93, FR-94; plan section 20,
P19; tasks T169 to T171).

Under wave approvals the owner acts twice per wave, each time with one command in their own terminal.
Each command refuses in an agent session: an agent never approves, merges or pushes the base (A1 rule 8).

`sdd-cloud wave approve-start W<n> -m "..."` (T169), the start approval. For the first wave, from the
intake waiting at G0, it:
1. brings back sdd/I-<id> (`pull`) and moves its drafts into place on the base. A draft that would
   replace a different file already on the base is refused before anything moves: the owner brings
   that one in by hand (runbook 9.2);
2. sets the baseline manifest's hashes, which the intake left as `[set when approved]`, and records G0
   for the manifest, and G1 for a drafted constitution, as the governed approvals do, with the owner's
   words (in a governed repository: one with governance/scripts/check_gate.py);
3. adopts the drafted constitution with `sdd constitution --skip` (Q25: one approval covers G0, the
   constitution and W1);
4. names the wave in DLG-001's `waves_named`;
5. commits as the owner, shows what the push sends and asks y/N;
6. pushes the base, runs `sync-base`, makes sdd/W<n> from the base, and puts it in the bucket with the
   start approval.
For a later wave, once the wave before it has landed (FR-94), it does steps 4 to 6 only. Without a yes,
the commit stays on the laptop; running the command again goes on from the push.
"""
from __future__ import annotations

import datetime as dt
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

import yaml

from sdd_cloud.agent_context import in_agent_session, load_sdd_governed
from sdd_cloud.audit_trail import log_owner_event
from sdd_cloud.cli import pull
from sdd_cloud.coordinate import waiting_gate
from sdd_cloud.dispatch import leases_in
from sdd_cloud.gitops import GitError, run_git
from sdd_cloud.intake import BASELINE_FOLDER, G0_PACK_PLACE, drafts_folder
from sdd_cloud.land import base_remote
from sdd_cloud.lease import read_lease
from sdd_cloud.nightly import sync_base
from sdd_cloud.waves import read_wave, record_wave_approval, save_wave_base, wave_branch

INTAKE_PREFIX = "I-"
UNSET_HASH = "[set when approved]"   # what the intake writes in each manifest row (prompts/intake.md)
ROADMAP = "docs/roadmap.md"          # the driver's ROADMAP
START_PACKS = "governance/packs/waves"   # PROPOSAL: each wave's start pack, beside the other gate packs (A6)
COMMIT_SUBJECT = "Start {wave} (wave approve-start)"


class WaveActRefused(RuntimeError):
    """The act cannot go on. The message says what changed, if anything, and what to do."""


def approve_start(repo: Path, wave: str, words: str, config, store, driver: Path, confirm, environ=None,
                  intake_id: str | None = None) -> str:
    """The start approval of `wave` (module docstring). `confirm(question)` is the owner's y/N before the
    push. Returns the report, or raises WaveActRefused."""
    repo = Path(repo)
    environ = os.environ if environ is None else environ
    refuse_unless_owner_terminal(environ, "only the owner approves a wave's start")
    base, governed = config.base_branch, load_sdd_governed(driver)
    refuse_unless_ready(repo, base, store, wave, config)
    remote = base_remote(repo, base)
    owner = owner_identity(repo, governed)
    said, touched = [], [governed.DELEGATION]
    if not committed_already(repo, base, remote, wave):
        intake_id = intake_id or waiting_intake(repo, store)
        if intake_id:
            lines, paths = bring_in_intake(repo, intake_id, wave, words, config, store, driver, governed, owner, environ)
            said, touched = said + lines, touched + paths
        else:
            refuse_before_the_previous_wave_lands(repo, config, store, wave)
        said.append(name_wave(repo, governed, wave))
        commit_as_owner(repo, wave, words, touched)
    to_push = run_git(repo, "log", "--oneline", "--no-decorate", base, "--not", f"--remotes={remote}")
    question = ("\n".join(said + [f"git push {remote} {base} sends:"])
                + "\n" + "\n".join(f"  {line}" for line in (to_push or "(no new commits)").splitlines())
                + f"\nPush {base} to {remote}, then send the new base and {wave_branch(wave)} to the cloud? [y/N] ")
    if not confirm(question):
        return "\n".join(said + [f"{wave}: the start is committed on {base} on this laptop only. Nothing was pushed or "
                                 "uploaded. When you are ready, run the same command again: it goes on from the push."])
    try:
        run_git(repo, "push", remote, base)
    except GitError as failure:
        raise WaveActRefused(f"{failure}\nNothing was uploaded. The start is committed on {base} on this laptop only. "
                             f"Bring {base} up to date with {remote}, then run the same command again.") from None
    said.append(sync_base(repo, config, store))
    said.append(start_wave(repo, store, wave, words, owner, base))
    return "\n".join(said)


# The refusals --------------------------------------------------------------------------------------

def refuse_unless_owner_terminal(environ, what: str) -> None:
    if in_agent_session(environ):   # A1 rule 8: an agent never approves, merges or pushes the base
        raise WaveActRefused(f"{what}. Run it from your own terminal. Nothing changed.")


def refuse_unless_ready(repo: Path, base: str, store, wave: str, config) -> None:
    """The refusals that change nothing: the switch, the checkout, and a start already approved."""
    if not config.coordination.get("wave_approvals"):
        raise WaveActRefused("coordination.wave_approvals is off in sdd-cloud.yaml, so a wave has no start approval. "
                             "Nothing changed.")
    if run_git(repo, "rev-parse", "--abbrev-ref", "HEAD") != base:
        raise WaveActRefused(f"{base} is not checked out. Check it out first: git -C {repo} switch {base}. Nothing changed.")
    if run_git(repo, "status", "--porcelain", "--untracked-files=no"):
        raise WaveActRefused(f"{base} has changes not committed. Commit or put them aside first. Nothing changed.")
    started = ((read_wave(store, wave) or {}).get("approvals") or {}).get("start")
    if started:
        raise WaveActRefused(f"{wave}: its start was approved at {started['at']} by {started['by']}. Nothing changed.")


def refuse_before_the_previous_wave_lands(repo: Path, config, store, wave: str) -> None:
    """FR-94 (Q27: A): a wave starts from the base once the wave before it has landed. A wave before it that
    never had a start approval was built before wave approvals, so it does not hold this one up."""
    waves = [entry["id"] for entry in (yaml.safe_load((repo / config.manifest).read_text()) or {}).get("waves") or []]
    if wave not in waves:
        raise WaveActRefused(f"{wave} is not a wave of {config.manifest} ({', '.join(waves) or 'it names none'}). "
                             "Nothing changed.")
    earlier = waves[waves.index(wave) - 1] if waves.index(wave) else None
    approvals = ((read_wave(store, earlier) or {}).get("approvals") or {}) if earlier else {}
    if approvals.get("start") and not approvals.get("end"):
        raise WaveActRefused(f"{earlier} has not landed yet, and {wave} starts from the base once it has (FR-94): "
                             f"sdd-cloud wave land {earlier}. Nothing changed.")


def committed_already(repo: Path, base: str, remote: str, wave: str) -> bool:
    """A start the owner committed earlier and did not push yet (they said no at the push)."""
    ahead = run_git(repo, "log", "--format=%s", base, "--not", f"--remotes={remote}").splitlines()
    return bool(ahead) and ahead[0] == COMMIT_SUBJECT.format(wave=wave)


# Steps 1 to 3: the intake ----------------------------------------------------------------------------

def waiting_intake(repo: Path, store) -> str | None:
    """The intake the cloud holds at G0, or None. Two or more are refused: the owner names one with --intake.
    An intake already brought back to this laptop counts only when named, as it may be one an earlier start
    used."""
    found = {lease.data["feature"] for lease in leases_in(store, "held")
             if lease.data["feature"].startswith(INTAKE_PREFIX) and waiting_gate(store, lease.data) == "g0"}
    if len(found) > 1:
        raise WaveActRefused(f"more than one intake waits: {', '.join(sorted(found))}. Name one with --intake. "
                             "Nothing changed.")
    return next(iter(found), None)


def bring_in_intake(repo: Path, intake_id: str, wave: str, words: str, config, store, driver: Path, governed,
                    owner: tuple[str, str], environ) -> tuple[list[str], list[str]]:
    """Steps 1 to 3. Returns (a line for each, the paths they wrote on the base)."""
    lease = read_lease(store, intake_id)
    if lease is not None and waiting_gate(store, lease.data) != "g0":
        raise WaveActRefused(f"{intake_id} is not waiting at G0 in the cloud: sdd-cloud status {intake_id}. Nothing changed.")
    pulled = pull(repo, intake_id, config, store, driver) if lease is not None else f"{intake_id}: already on this laptop"
    drafts = repo / ".sdd" / "worktrees" / intake_id / drafts_folder(intake_id)
    if not drafts.is_dir():
        raise WaveActRefused(f"{intake_id} has no drafts on this laptop ({drafts.relative_to(repo)}). Nothing changed.")
    moves, left = draft_places(drafts, config, governed, wave)
    replaced = [place for draft, place in moves if (repo / place).is_file() and (repo / place).read_bytes() != draft.read_bytes()]
    if replaced:
        raise WaveActRefused(f"{pulled.splitlines()[0]}. Its drafts would replace files on {config.base_branch}: "
                             f"{', '.join(replaced)}. Bring those in by hand (runbook 9.2) and commit; then run "
                             f"approve-start again with --intake {intake_id}. Nothing was moved.")
    for draft, place in moves:
        (repo / place).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(draft, repo / place)
    said = [pulled.splitlines()[0], f"drafts moved into place: {len(moves)} files"
            + (f"; left in the intake's worktree: {', '.join(left)}" if left else "")]
    lines, records = approve_baseline(repo, governed, owner, words, constitution=(drafts / "constitution.md").is_file())
    said += lines
    if (drafts / "constitution.md").is_file():
        said.append(run_driver(repo, config, driver, environ, "constitution", "--skip"))
    return said, [place for _, place in moves] + records


def draft_places(drafts: Path, config, governed, wave: str) -> tuple[list[tuple[Path, str]], list[str]]:
    """(each draft with its place on the base, the drafts that have none). The places are the ones
    `pull I-<id>` prints, and the design reference (D25), the constitution, the roadmap and the start pack."""
    fixed = {"features.yml": config.manifest, Path(governed.DELEGATION).name: governed.DELEGATION,
             "G0-pack.md": G0_PACK_PLACE, "constitution.md": governed.CONSTITUTION, "roadmap.md": ROADMAP,
             "start-pack.md": f"{START_PACKS}/{wave}/start-pack.md"}
    moves, left = [], []
    for draft in sorted(path for path in drafts.rglob("*") if path.is_file()):
        name = draft.relative_to(drafts).as_posix()
        if name in fixed:
            moves.append((draft, fixed[name]))
        elif name.startswith("baseline/"):
            moves.append((draft, f"{BASELINE_FOLDER}/{name.removeprefix('baseline/')}"))
        elif name.startswith("design/"):
            moves.append((draft, name))
        else:
            left.append(name)
    return moves, left


def approve_baseline(repo: Path, governed, owner: tuple[str, str], words: str,
                     constitution: bool) -> tuple[list[str], list[str]]:
    """Step 2: the manifest's hashes, then G0 (and G1), checked with the repository's own gate check.
    Returns (a line for each, the records written)."""
    manifest = repo / BASELINE_FOLDER / "BASELINE-MANIFEST.md"
    if manifest.is_file():
        set_manifest_hashes(repo, manifest, governed)
    if not governed.enabled(repo):
        return ["not a governed repository (no governance/scripts/check_gate.py): no G0 or G1 record"], []
    login, name = owner
    records = [write_g0(repo, governed, manifest, login, name, words)]
    said = [f"G0 recorded for {manifest.relative_to(repo).as_posix()}"]
    if constitution:
        records.append(governed.write_record(repo, "G1", None, login, name, None, words))
        said.append(f"G1 recorded for {governed.CONSTITUTION}")
    gates = ["--gate", "G0", "--baseline"] + (["--gate", "G1"] if constitution else [])
    checked = subprocess.run([sys.executable, "governance/scripts/check_gate.py", *gates], cwd=repo,
                             capture_output=True, text=True)
    if checked.returncode != 0:
        raise WaveActRefused(f"the gate check refused the new approvals:\n{(checked.stdout + checked.stderr).strip()}\n"
                             "The drafts and records are in place and not committed: fix them, or put them back with "
                             "git restore and git clean, then run approve-start again with --intake.")
    return said, [record.relative_to(repo).as_posix() for record in records]


def set_manifest_hashes(repo: Path, manifest: Path, governed) -> None:
    """Fill each `[set when approved]` with the SHA-256 of the file its row names (the row's second cell),
    as check_gate.py --hash prints it."""
    lines = []
    for line in manifest.read_text().splitlines():
        if UNSET_HASH in line:
            path = line.strip().strip("|").split("|")[1].strip().strip("`")
            if not (repo / path).is_file():
                raise WaveActRefused(f"the baseline manifest names {path}, which is not on the base. "
                                     "Fix the manifest, then run approve-start again with --intake. "
                                     "The drafts are in place, not committed.")
            line = line.replace(UNSET_HASH, governed.sha256(repo / path))
        lines.append(line)
    manifest.write_text("\n".join(lines) + "\n")


def write_g0(repo: Path, governed, manifest: Path, login: str, name: str, words: str) -> Path:
    """The G0 record, in the form the governed module writes the other gates' records. Returns its path."""
    quote = json.dumps   # a JSON string is also a valid double-quoted YAML string
    lines = ["gate: G0", "feature: project", "decision: approved", f"approver: {quote(name)}",
             f"approver_github: {quote(login)}", "role: product-owner", f"date: {quote(dt.date.today().isoformat())}",
             "conditions: []", "artifacts:", f"  - path: {manifest.relative_to(repo).as_posix()}",
             f"    sha256: {quote(governed.sha256(manifest))}", f"notes: {quote(words)}"]
    record = repo / governed.APPROVALS / "project" / "G0.yaml"
    record.parent.mkdir(parents=True, exist_ok=True)
    record.write_text("\n".join(lines) + "\n")
    return record


def run_driver(repo: Path, config, driver: Path, environ, *args: str) -> str:
    env = {**environ, "SDD_HOME": str(repo), "SDD_MANIFEST": str(repo / config.manifest)}
    done = subprocess.run([sys.executable, str(driver), *args], cwd=repo, env=env, capture_output=True, text=True)
    if done.returncode != 0:
        raise WaveActRefused(f"sdd {' '.join(args)} failed:\n{(done.stdout + done.stderr).strip()}\n"
                             "The drafts and records are in place and not committed. Fix the cause, then run "
                             "approve-start again with --intake.")
    return done.stdout.strip()


# Steps 4 to 6 ------------------------------------------------------------------------------------

def name_wave(repo: Path, governed, wave: str) -> str:
    """Step 4: add the wave to DLG-001's `waves_named`, keeping the rest of the file as it is."""
    record = repo / governed.DELEGATION
    if not record.is_file():
        raise WaveActRefused(f"there is no DLG-001 at {governed.DELEGATION}, so the cloud may run no wave. "
                             "Nothing was committed.")
    text = record.read_text()
    named = (yaml.safe_load(text) or {}).get("waves_named") or []
    if wave in named:
        return f"DLG-001 already names {wave}"
    line = f"waves_named: {json.dumps([*named, wave])}"
    changed = re.sub(r"(?m)^waves_named:.*$", line, text, count=1) if re.search(r"(?m)^waves_named:", text) \
        else text.rstrip("\n") + "\n" + line + "\n"
    if (yaml.safe_load(changed) or {}).get("waves_named") != [*named, wave]:
        raise WaveActRefused(f"DLG-001's waves_named is not on one line, so {wave} could not be added safely. Add it "
                             "yourself, commit, then run approve-start again. Nothing was committed.")
    record.write_text(changed)
    return f"DLG-001 now names {wave}"


def commit_as_owner(repo: Path, wave: str, words: str, paths: list[str]) -> None:
    """Step 5: one commit of the paths the act wrote, with the laptop's own git identity and the owner's words
    as its body. It is made even when nothing changed (a later wave DLG-001 already names), so the approval
    is in the history."""
    run_git(repo, "add", "--", *sorted(set(paths)))
    run_git(repo, "commit", "-q", "--allow-empty", "-m", COMMIT_SUBJECT.format(wave=wave), "-m", words)


def start_wave(repo: Path, store, wave: str, words: str, owner: tuple[str, str], base: str) -> str:
    """Step 6, after the push and sync: sdd/W<n> from the base, in the bucket with the start approval."""
    branch, head = wave_branch(wave), run_git(repo, "rev-parse", base)
    try:
        made = run_git(repo, "rev-parse", "--verify", "--quiet", branch)
    except GitError:
        made = None
    if made and made != head:
        raise WaveActRefused(f"{base} is pushed and sent, but {branch} already exists at {made[:12]}, not at {head[:12]}. "
                             f"Look at it before you remove it; then run approve-start again.")
    if not made:
        run_git(repo, "branch", branch, base)
    at = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    save_wave_base(repo, store, wave, at)
    approval = {"at": at, "by": owner[0] or owner[1], "words": words, "commit": head}
    record_wave_approval(store, wave, "start", approval)
    log_owner_event(repo, "wave_start_approved", wave, by=approval["by"], words=words, commit=head)
    return f"{wave}: started. The cloud builds it from {branch} at {head[:12]}."


def owner_identity(repo: Path, governed) -> tuple[str, str]:
    """(GitHub login, full name) as the governed approvals read them; in a repository that is not governed,
    the laptop's git name only. A bot or agent account is refused there."""
    try:
        return governed.approver(None, None, repo)
    except governed.Problem as problem:
        if governed.enabled(repo):
            raise WaveActRefused(f"{problem} Nothing changed.") from None
    return "", run_git(repo, "config", "user.name")
