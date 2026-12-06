"""Counts the page calls the fr_009 test makes, for the framework answer key at a git revision (arg 1) or the working copy."""
import json, math, subprocess, sys

path = "data/synthetic/answer-key/framework-answer-key.json"
if len(sys.argv) > 1:
    text = subprocess.run(["git", "show", f"{sys.argv[1]}:{path}"], capture_output=True, text=True, check=True).stdout
else:
    text = open(path).read()
key = json.loads(text)
pages = sum(max(1, math.ceil(len(u["visible"]) / key["pageSize"])) for l in key["lists"] for u in l["users"])
print(sys.argv[1:] or "working copy", "page calls:", pages, "pageSize:", key["pageSize"])
