import { it } from "vitest";
import { keyCase, keyPageOf } from "../tests/support/data-quality-key";

it("lead page", () => {
  const out: string[] = [];
  for (const [alias, view] of [["leadA", "all"], ["networkSteward", "mine"], ["networkSteward", "all"]] as const) {
    const page = keyPageOf(alias, view);
    for (const list of Object.keys(page.lists)) {
      const types: Record<string, number> = {};
      for (const item of page.lists[list as never] as Array<{ caseId: string }>) { const t = item.caseId.replace(/-?\d+$/, ""); types[t] = (types[t] ?? 0) + 1; }
      out.push(`${alias}/${view} ${list}: ${JSON.stringify(types)}`);
    }
  }
  console.log(out.join("\n"));
});
