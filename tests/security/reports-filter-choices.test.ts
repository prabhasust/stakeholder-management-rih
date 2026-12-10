// F-027 T030 (T-FILT-03; FR-005, FS-ACC-04): the filter choices come from the viewer's own counted rows, and asking for a
// hidden organisation answers exactly as asking for one that does not exist.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { figuresOfReply, startReportsSystem, viewPath, WIDEST_QUERY, type ReportsSystem } from "../helpers/reports-system";
import { seededReportRecords } from "../support/reports-key-records";

const organisations = [...seededReportRecords().values()].filter((record) => record.entitySet === "accounts");

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

describe("T-FILT-03 filter choices", () => {
  it("offers only values that find a counted row for that viewer", async () => {
    const view = await hub.get("V1-NET-ENG-GEN", viewPath("engager", WIDEST_QUERY));
    const choices = view.body.filterChoices as Record<"roles" | "topics" | "organisations", Array<{ id: string; name: string }>>;
    let checked = 0;

    for (const [filter, offered] of [["role", choices.roles], ["topic", choices.topics], ["organisation", choices.organisations]] as const) {
      expect(offered.length, filter).toBeGreaterThan(0);
      for (const choice of offered) {
        expect(choice.name, filter).not.toBe("");
        const filtered = await hub.get("V1-NET-ENG-GEN", viewPath("engager", { ...WIDEST_QUERY, [filter]: choice.id }));
        const counts = Object.values(figuresOfReply(filtered.body));
        // A risk raised before the period can be on the escalated list only, which the Engager view does not have.
        expect(counts.some((count) => count > 0), `${filter} ${choice.name}`).toBe(true);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(0);
  }, 180_000);

  it("answers a hidden organisation as it answers one that does not exist", async () => {
    const hidden = organisations.find((record) => record.scope === "retail-facing" && record.sensitivity === "general")!;

    const asked = await hub.get("V1-NET-ENG-GEN", viewPath("engager", { organisation: hidden.id }));
    const unknown = await hub.get("V1-NET-ENG-GEN", viewPath("engager", { organisation: randomUUID() }));

    expect(asked.status).toBe(200);
    expect(asked.body).toEqual(unknown.body);
    expect(asked.body.filters.organisation).toBeUndefined();
    expect(asked.body.filters.statement).toContain("Organisation: not available");
    expect(Object.values(figuresOfReply(asked.body)).filter((count) => count > 0)).toEqual([]);
    expect(asked.text).not.toContain(String(hidden.form.name));
  });
});
