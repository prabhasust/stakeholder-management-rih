#!/usr/bin/env python3
"""Switch the build agent from GitHub Copilot to Claude Code. A PERSON runs this, from the
repository root:

    python3 governance/packs/decisions/apply-claude-code-switch.py

What it does (trialled on a throwaway copy of this repository first):
  1. `specify integration switch claude`: Spec Kit's commands are installed for Claude Code and
     Copilot's are removed. .claude/settings.json and the guardrail hooks are left as they are.
  2. Re-installs the governed preset, so the Claude Code commands carry the gate checks.
  3. Sets the Claude Code options in agent.env: model, effort, permission mode and the commands
     the agent may run without asking. Change MODEL, EFFORT or ALLOWED below first if you wish.
  4. Amends waiver WVR-002, which described the build agent as a Microsoft product. Claude Code is
     not, so the waiver now also covers NFR-AI-02 for the same build-time activity.

It commits nothing. Afterwards you still need to: sign in to Claude Code, and reset the seven
features that were cut off, so they start again under the new agent.
"""
import re
import subprocess
import sys
from pathlib import Path

MODEL = "claude-sonnet-5-5"
EFFORT = "high"
# Commands the agent may run without asking, beyond those already allowed in .claude/settings.json.
# Nobody is there to answer a prompt in an unattended run, so anything not allowed is refused.
ALLOWED = [
    "Bash(.specify/scripts/bash/*)",        # Spec Kit's own scripts (create the feature folder, check prerequisites)
    "Bash(python3 governance/scripts/*)",   # the gate and other read-only checks
    "Bash(npm ci*)", "Bash(npm run *)", "Bash(npm test*)",
    "Bash(git rev-parse*)", "Bash(git branch --show-current*)", "Bash(shasum *)",
]
# The driver commits after a person approves; the agent never commits or pushes.
DENIED = ["Bash(git push*)", "Bash(git commit*)"]

LIBRARY = Path("speckit-governed-sdd-library")
AGENT_ENV = Path("agent.env")
WAIVER = Path("governance/decisions/WVR-002-build-time-ai-writer.md")
KEY = "SPECKIT_INTEGRATION_CLAUDE_EXTRA_ARGS"


def run(cmd):
    print("   $ " + " ".join(str(part) for part in cmd))
    result = subprocess.run(cmd, stdin=subprocess.DEVNULL, capture_output=True, text=True)
    if result.returncode:
        sys.exit(f"FAILED ({result.returncode}):\n{result.stdout}{result.stderr}")


def quoted(values):
    return " ".join(f"'{value}'" for value in values)


def main():
    if not AGENT_ENV.is_file() or not LIBRARY.is_dir():
        sys.exit("Run this from the repository root (the folder that holds agent.env).")

    print("1. Spec Kit: switch the integration to Claude Code")
    status = subprocess.run(["specify", "integration", "status"], capture_output=True, text=True).stdout
    if "Default integration: claude" not in status:
        run(["specify", "integration", "switch", "claude"])
    else:
        print("   already on Claude Code")

    print("2. Re-install the governed preset for the new commands")
    run(["specify", "preset", "remove", "governed-sdd"])
    run(["specify", "preset", "add", "--dev", str(LIBRARY / "C-speckit-preset-governed-sdd"), "--priority", "5"])

    print("3. agent.env: Claude Code options")
    line = (f"{KEY}=--model {MODEL} --effort {EFFORT} --permission-mode acceptEdits "
            f"--allowedTools {quoted(ALLOWED)} --disallowedTools {quoted(DENIED)}")
    kept = [existing for existing in AGENT_ENV.read_text().splitlines() if KEY not in existing]
    AGENT_ENV.write_text("\n".join(kept).rstrip("\n") + "\n\n# --- Claude Code (the build agent from 1 Dec 2026) ---\n" + line + "\n")
    print(f"   model {MODEL}, effort {EFFORT}, edits accepted, {len(ALLOWED)} command patterns allowed, commit and push denied")

    print("4. Waiver WVR-002: the build agent is no longer a Microsoft product")
    if WAIVER.is_file():
        text = WAIVER.read_text()
        amended = re.sub(
            r"NFR-AI-02 \(no AI vendor other than Microsoft without\n\s*the client's approval\) is noted: the coding agent is a Microsoft product\.",
            "NFR-AI-02 (no AI vendor other than Microsoft without\n  the client's approval) is waived for the same activity: from 1 December 2026 the coding agent\n"
            "  is Claude Code, an Anthropic product. The client's approval is required before any client sees\n  the content (see the condition below).",
            text)
        if amended != text:
            WAIVER.write_text(amended)
            print("   amended")
        else:
            print("   no change made (already amended, or the wording differs: check it by hand)")
    else:
        print("   waiver file not found; nothing to amend")

    print("""
Done. Nothing was committed. Next, in this order:
  a. Review with `git status` and `git diff agent.env`, then commit.
  b. Sign in to Claude Code: run `claude`, then /login. Its saved sign-in has expired.
  c. Discard the seven runs that were cut off, so they start again under the new agent.
""")


if __name__ == "__main__":
    main()
