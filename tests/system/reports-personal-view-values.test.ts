// F-027 T053 (T-PV-03; FR-023): a saved record value the owner may no longer open is removed when the view is
// reopened, the reply says so, and the record's name appears nowhere.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startReportsSystem, type ReportsSystem } from "../helpers/reports-system";
import { callViews, newView, savedView } from "../helpers/reports-views";

const OWNER = "V1-NET-ENG-GEN" as const;
const NETWORK = 100000000;

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

async function organisationCards(): Promise<Array<{ id: string; displayName: string }>> {
  const token = await hub.system.tokenFor(FIXED_VIEWERS[OWNER]);
  const reply = await sendRequest(hub.system.certificate, `${hub.system.addresses.backend}/api/v1/register/stakeholders?kind=organisation&pageSize=100`, {
    headers: { authorization: `Bearer ${token}` },
  });
  return (reply.json() as { cards: Array<{ id: string; displayName: string }> }).cards;
}

describe("T-PV-03 a saved value after the owner's access changed", () => {
  it("fr_023 is removed, with the words for it, and the organisation is named nowhere", async () => {
    const stored = hub.system.records.readRows("accounts");
    const network = new Set(stored.filter((row) => row.srih_scope === NETWORK).map((row) => row.accountid));
    const organisation = (await organisationCards()).find((card) => network.has(card.id))!;
    const filters = [{ name: "kind", value: "person" }, { name: "organisation", value: organisation.id, recordTable: "organisation" }];
    const saved = await savedView(hub, OWNER, newView("By organisation", filters));
    const before = await callViews(hub, OWNER, `/${saved.id}`);
    expect(before.json()).toMatchObject({ someValuesUnavailable: false, view: { filters } });

    // A move: the owner now holds the other team's scope only.
    hub.system.records.changeUserAccess(FIXED_VIEWERS[OWNER], { scopes: ["retail-facing"] });
    const after = await callViews(hub, OWNER, `/${saved.id}`);

    expect(after.status, after.text).toBe(200);
    expect(after.json()).toMatchObject({ someValuesUnavailable: true, view: { filters: [{ name: "kind", value: "person" }] } });
    expect(after.text).not.toContain(organisation.id);
    expect(after.text).not.toContain(organisation.displayName);
    hub.system.records.reset();
  });
});
