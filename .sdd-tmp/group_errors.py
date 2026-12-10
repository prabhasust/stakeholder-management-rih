"""Groups the failures of a stopped Playwright run by spec file and first error lines."""
import collections
import glob
import re

groups = collections.defaultdict(list)
for path in glob.glob("test-results/*/error-context.md"):
    text = open(path).read()
    name = re.search(r"- Name: (.*)", text).group(1)
    block = re.search(r"# Error details\s+```\n(.*?)```", text, re.S).group(1)
    lines = [line.strip() for line in block.splitlines() if line.strip()][:6]
    error = re.sub(r"\d+(\.\d+)?", "N", " | ".join(lines))[:260]
    groups[(name.split(" >> ")[0], error)].append(name)

for (spec, error), names in sorted(groups.items(), key=lambda item: (item[0][0], -len(item[1]))):
    print(len(names), spec, "::", error)
    print("      e.g.", names[0].split(" >> ", 1)[1][:150])
