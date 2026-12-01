#!/usr/bin/env python3
"""Report what the build agent spent on each stage of each feature.

    python3 scripts/agent-cost-report.py            # every feature the driver has run
    python3 scripts/agent-cost-report.py F-008      # one feature

It reads the session records Claude Code keeps for each feature worktree (under ~/.claude/projects)
and adds up the tokens of every model call. Costs are ESTIMATES at API list prices per million
tokens; a subscription plan bills differently. It reads only token counts, never message content
beyond the first line of each run, which names the stage. Standard library only.
"""
import collections
import glob
import json
import os
import re
import sys

# Estimated price per million tokens: (input, output, cache read). A cache write costs 1.25 x input.
# Haiku is priced at its rate for prompts up to 100,000 tokens; longer prompts cost about five times
# that, so a Haiku figure here is a lower bound.
PRICES = {"opus": (4.00, 20.00, 0.20), "sonnet": (2.00, 10.00, 0.10), "haiku": (0.10, 0.50, 0.01)}
# Prompt files the driver uses for its own steps, and the stage each one means.
PROMPT_STAGES = [("review", "independent-review.md"), ("revise", "apply-feedback.md"),
                 ("checklist-resolve", "checklist-resolve.md"), ("fix", "fix-failures.md")]


def stage_of(first_message: str) -> str:
    command = re.search(r"/?speckit[.-]([a-z]+)", first_message)
    if command:
        return command.group(1)
    for stage, marker in PROMPT_STAGES:
        if marker in first_message:
            return stage
    return "other"


def read_run(path: str):
    """One session file -> (stage, model family, token totals), or None if it made no model call."""
    stage, family, seen = None, "", set()
    tokens = collections.Counter()
    for line in open(path, errors="replace"):
        try:
            record = json.loads(line)
        except ValueError:
            continue
        message = record.get("message") or {}
        if stage is None and record.get("type") == "user":
            content = message.get("content")
            text = content if isinstance(content, str) else " ".join(
                part.get("text", "") for part in content or [] if isinstance(part, dict))
            stage = stage_of(text)
        usage = message.get("usage")
        if record.get("type") != "assistant" or not usage or message.get("id") in seen:
            continue        # one model call is written once per content block; count it once
        seen.add(message.get("id"))
        family = next((name for name in PRICES if name in (message.get("model") or "")), family)
        tokens["calls"] += 1
        tokens["input"] += usage.get("input_tokens", 0)
        tokens["cache_write"] += usage.get("cache_creation_input_tokens", 0)
        tokens["cache_read"] += usage.get("cache_read_input_tokens", 0)
        tokens["output"] += usage.get("output_tokens", 0)
    return (stage or "other", family or "?", tokens) if tokens["calls"] else None


def cost(family: str, tokens) -> float:
    price_in, price_out, price_read = PRICES.get(family, PRICES["opus"])
    return (tokens["input"] * price_in + tokens["cache_write"] * price_in * 1.25
            + tokens["cache_read"] * price_read + tokens["output"] * price_out) / 1_000_000


def main():
    wanted = sys.argv[1:]
    folders = sorted(glob.glob(os.path.expanduser("~/.claude/projects/*-sdd-worktrees-*")))
    grand_total = 0.0
    for folder in folders:
        feature = folder.rsplit("-worktrees-", 1)[1]
        if wanted and feature not in wanted:
            continue
        rows = collections.defaultdict(lambda: [0, collections.Counter(), 0.0])   # runs, tokens, cost
        for path in glob.glob(folder + "/**/*.jsonl", recursive=True):
            run = read_run(path)
            if not run:
                continue
            stage, family, tokens = run
            row = rows[f"{stage} ({family})"]
            row[0] += 1
            row[1] += tokens
            row[2] += cost(family, tokens)
        if not rows:
            continue
        total = sum(row[2] for row in rows.values())
        grand_total += total
        print(f"\n{feature}   estimated ${total:.2f}")
        print(f"  {'stage (model)':28} runs  calls  context read  output   est. cost")
        for name, (runs, tokens, spent) in sorted(rows.items(), key=lambda item: -item[1][2]):
            print(f"  {name:28} {runs:4} {tokens['calls']:6} {tokens['cache_read'] / 1e6:10.1f}M "
                  f"{tokens['output'] / 1000:6.0f}k   ${spent:6.2f}")
    print(f"\nAll features shown: estimated ${grand_total:.2f} (API list prices; estimate only)")


if __name__ == "__main__":
    main()
