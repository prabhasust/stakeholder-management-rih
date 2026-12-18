// F-027 T030 (T-FILT-02; FR-005, D2, BRU-01): a role belongs to a person's part in one interaction. A person who held it
// somewhere else does not make another interaction match.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  caseQuery, everythingShown, startReportsSystem, WIDEST_QUERY, type ReportsSystem,
} from "../helpers/reports-system";
import { recordsSeed } from "../support/reports-pack-files";

const links = recordsSeed().records.map((item) => item.mockSeedForm as Record<string, unknown>)
  .filter((form) => form["@srih.entitySet"] === "srih_links");

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

const interactionIds = async (query: Record<string, string>) => {
  const shown = await everythingShown(hub, "V4-EXEC-RES", "executive", query);
  return new Set(shown.rows.filter((row) => row.kind === "interaction").map((row) => row.id));
};

describe("T-FILT-02 the role filter reads the role on the interaction's own links", () => {
  it("counts only interactions with a link in that role", async () => {
    const role = caseQuery("FC-ROLE").role;
    const withRole = new Set(links.filter((link) => link._srih_role_value === role).map((link) => String(link._srih_artefact_value)));
    const holders = new Set(links.filter((link) => link._srih_role_value === role).map((link) => String(link._srih_person_value)));

    const all = await interactionIds(WIDEST_QUERY);
    const filtered = await interactionIds({ ...WIDEST_QUERY, role });

    expect(filtered.size).toBeGreaterThan(0);
    expect([...filtered].filter((id) => !withRole.has(id))).toEqual([]);
    // The case the rule is about is present: a shown interaction with a holder of the role, who does not hold it there.
    const elsewhere = [...all].filter((id) => !withRole.has(id)
      && links.some((link) => link._srih_artefact_value === id && holders.has(String(link._srih_person_value))));
    expect(elsewhere.length).toBeGreaterThan(0);
  }, 180_000);
});
