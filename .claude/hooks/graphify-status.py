#!/usr/bin/env python3
"""UserPromptSubmit hook: show a graphify status line on every prompt.

Fires once per user prompt — regardless of whether the turn ends up calling
Bash/Grep/Read at all — so graphify's presence in this repo is visible even
on turns that never touch the PreToolUse guard. Deliberately cheap: reads
GRAPH_REPORT.md's own Summary/Freshness lines instead of loading graph.json
(thousands of nodes), so it costs nothing per prompt and never runs the LLM.

Fails silently (prints nothing, exits 0) if the graph hasn't been built yet
— a missing graph must never block a prompt.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

REPORT = Path("graphify-out/GRAPH_REPORT.md")


def main() -> None:
    if not REPORT.is_file():
        return
    try:
        text = REPORT.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return

    summary_match = re.search(r"^- (\d[\d,]* nodes .* communities[^\n]*)$", text, re.MULTILINE)
    summary = summary_match.group(1) if summary_match else "graph present"

    built_match = re.search(r"Built from commit:\s*`([0-9a-f]+)`", text)
    built = built_match.group(1) if built_match else None

    freshness = ""
    if built:
        try:
            result = subprocess.run(
                ["git", "rev-parse", "--short=8", "HEAD"],
                capture_output=True,
                text=True,
                timeout=2,
            )
            current = result.stdout.strip()
            if current and (current.startswith(built) or built.startswith(current)):
                freshness = " · fresh"
            elif current:
                freshness = " · stale for this commit (run `graphify update .`)"
        except (OSError, subprocess.SubprocessError):
            pass

    message = f"\U0001f578️ graphify: {summary}{freshness}"
    sys.stdout.write(json.dumps({"systemMessage": message}))


if __name__ == "__main__":
    main()
