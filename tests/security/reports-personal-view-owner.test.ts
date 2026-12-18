// F-027 T053 (T-PV-02; FR-023, BRU-003, FS-ACC-09): nobody but the owner lists, opens, changes or deletes a personal
// view, the hub administrator included, and no reply tells them it exists.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startReportsSystem, type ReportsSystem } from "../helpers/reports-system";
import { callViews, createView, newView, savedView, viewNames, type PersonalViewBody } from "../helpers/reports-views";

const OWNER = "V1-NET-ENG-GEN" as const;
const OTHERS = ["V2-NET-ENG-RES", "V8-ADMIN"] as const;

let hub: ReportsSystem;
let view: PersonalViewBody;
beforeAll(async () => {
  hub = await startReportsSystem();
  view = await savedView(hub, OWNER, newView("Mine alone"));
}, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

/** The reply's words without the request's own identifier. */
const wordsOf = (text: string) => text.replace(/"requestId":"[^"]*",?/g, "");

describe.each(OTHERS)("T-PV-02 %s and another user's view", (viewer) => {
  it.each([
    ["open", {}],
    ["rename", { method: "PATCH" as const, body: { name: "Taken" } }],
    ["delete", { method: "DELETE" as const }],
  ])("fr_023 cannot %s it, and gets the body of a random id", async (_what, options) => {
    const call = (id: string) => callViews(hub, viewer, `/${id}`, { ...options, version: "method" in options ? view.version : undefined });
    const theirs = await call(view.id);
    const none = await call(randomUUID());

    expect([theirs.status, none.status]).toEqual([404, 404]);
    expect(wordsOf(theirs.text)).toBe(wordsOf(none.text));
    expect(theirs.text).not.toContain("Mine alone");
    expect(hub.system.records.readRows("srih_personalviews").find((row) => row.srih_personalviewid === view.id))
      .toMatchObject({ srih_name: "Mine alone", statecode: 0 });
  });
});

describe("T-PV-02 the list", () => {
  it("fr_023 shows another business user none of the owner's views", async () => {
    expect(await viewNames(hub, "V2-NET-ENG-RES")).toEqual([]);
    expect(await viewNames(hub, OWNER)).toEqual(["Mine alone"]);
  });

  it("fr_023 is refused to the hub administrator, who cannot create one either", async () => {
    const listed = await callViews(hub, "V8-ADMIN", "?listId=register-stakeholders");
    const created = await createView(hub, "V8-ADMIN", newView("Admin view"));

    expect([listed.status, created.status]).toEqual([403, 403]);
    expect(listed.text + created.text).not.toContain("Mine alone");
  });
});
