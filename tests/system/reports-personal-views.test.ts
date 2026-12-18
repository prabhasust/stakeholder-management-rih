// F-027 T053 (T-PV-01; FR-021, FR-022, FR-023, FS-RPT-06): saving, reopening, renaming and deleting a personal view
// through the started system, its limits, a repeated request, and the row the store holds.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { withRolesRemoved } from "../helpers/reports-rights";
import { startReportsSystem, type ReportsSystem } from "../helpers/reports-system";
import { callViews, createView, LIST_ID, newView, savedView, viewNames, type CallOptions, type PersonalViewBody } from "../helpers/reports-views";

const ME = "V1-NET-ENG-GEN" as const;
const filters = [{ name: "kind", value: "person" }, { name: "status", value: "active" }];

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

const storedRow = (id: string) => hub.system.records.readRows("srih_personalviews").find((row) => row.srih_personalviewid === id)!;

describe("T-PV-01 one user's personal view", () => {
  it("fr_021 is saved, listed, reopened with the same filters, renamed and deleted", async () => {
    const saved = await savedView(hub, ME, newView("Active people", filters, "status"));
    expect(saved).toMatchObject({ listId: LIST_ID, name: "Active people", filters, chartColumn: "status" });
    expect(await viewNames(hub, ME)).toContain("Active people");

    const opened = await callViews(hub, ME, `/${saved.id}`);
    expect(opened.status, opened.text).toBe(200);
    expect(opened.json()).toEqual({ view: saved, someValuesUnavailable: false });
    expect(opened.headers.etag).toBe(saved.version);

    const renamed = await callViews(hub, ME, `/${saved.id}`, { method: "PATCH", version: saved.version, body: { name: "People" } });
    expect(renamed.status, renamed.text).toBe(200);
    const after = renamed.json() as PersonalViewBody;
    expect(after).toMatchObject({ name: "People", filters, chartColumn: "status" });

    const deleted = await callViews(hub, ME, `/${saved.id}`, { method: "DELETE", version: after.version });
    expect(deleted.status, deleted.text).toBe(204);
    expect(deleted.text).toBe("");
    expect(await viewNames(hub, ME)).not.toContain("People");
    expect((await callViews(hub, ME, `/${saved.id}`)).status).toBe(404);
  });

  it("fr_023 is stored as its owner's own row, hub-wide and general", async () => {
    const saved = await savedView(hub, ME, newView("Stored", filters));
    expect(storedRow(saved.id)).toMatchObject({
      _srih_responsibleperson_value: FIXED_VIEWERS[ME], srih_scope: 100000003, srih_sensitivity: 100000000, srih_listid: LIST_ID,
    });
  });

  it("fr_021 a name already used on the list is 409, and a repeat of the same save is answered once", async () => {
    const key = randomUUID();
    const first = await createView(hub, ME, newView("Twice"), key);
    const repeat = await createView(hub, ME, newView("Twice"), key);
    expect(repeat.status).toBe(201);
    expect(repeat.json()).toEqual(first.json());

    const again = await createView(hub, ME, newView("Twice"));
    expect(again.status).toBe(409);
    expect(again.json()).toMatchObject({ type: "urn:srih:problem:conflict" });

    const other = await savedView(hub, ME, newView("Other"));
    const clash = await callViews(hub, ME, `/${other.id}`, { method: "PATCH", version: other.version, body: { name: "Twice" } });
    expect(clash.status).toBe(409);
  });

  it("fr_021 a repeat of a delete is answered once", async () => {
    const saved = await savedView(hub, ME, newView("Deleted twice"));
    const remove: CallOptions = { method: "DELETE", version: saved.version, key: randomUUID() };
    expect((await callViews(hub, ME, `/${saved.id}`, remove)).status).toBe(204);
    expect((await callViews(hub, ME, `/${saved.id}`, remove)).status).toBe(204);
  });

  it.each(["create", "rename", "delete"] as const)("fr_023 a repeat of a %s after the right was removed is 403, logged", async (change) => {
    const saved = await savedView(hub, ME, newView(`Right removed, ${change}`));
    const requests: Record<typeof change, [string, CallOptions]> = {
      create: ["", { method: "POST", body: newView("Right removed, made") }],
      rename: [`/${saved.id}`, { method: "PATCH", version: saved.version, body: { name: "Right removed, renamed" } }],
      delete: [`/${saved.id}`, { method: "DELETE", version: saved.version }],
    };
    const [path, options] = requests[change];
    const key = randomUUID();
    expect((await callViews(hub, ME, path, { ...options, key })).status).toBeLessThan(300);
    const logged = hub.system.records.accessLogRows().length;

    await withRolesRemoved(hub, ME, async () => {
      const repeat = await callViews(hub, ME, path, { ...options, key });

      expect(repeat.status, repeat.text).toBe(403);
      expect(repeat.text).not.toContain("Right removed");
      expect(hub.system.records.accessLogRows().length).toBeGreaterThan(logged);
    });
  });

  it("fr_023 a stale version is 412 and nothing changes", async () => {
    const saved = await savedView(hub, ME, newView("Versioned"));
    const rename = (name: string) => callViews(hub, ME, `/${saved.id}`, { method: "PATCH", version: saved.version, body: { name } });
    expect((await rename("Version two")).status).toBe(200);
    expect((await rename("Version three")).status).toBe(412);
    expect((await callViews(hub, ME, `/${saved.id}`, { method: "DELETE", version: saved.version })).status).toBe(412);
    expect(storedRow(saved.id).srih_name).toBe("Version two");
  });

  it.each([
    ["an extra property scope", { ...newView("x1"), scope: "network" }],
    ["an extra property owner", { ...newView("x2"), owner: randomUUID() }],
    ["more than 20 filters", newView("x3", Array.from({ length: 21 }, (_, index) => ({ name: `f${index}`, value: "a" })))],
    ["an empty name", newView("   ")],
    ["a name of 81 characters", newView("n".repeat(81))],
    ["a record table the hub does not hold", newView("x4", [{ name: "organisation", value: randomUUID(), recordTable: "salaries" }])],
    ["a filter with an extra property", newView("x5", [{ name: "kind", value: "person", label: "x" } as never])],
    ["a list id out of its pattern", { ...newView("x6"), listId: "Register" }],
  ])("fr_021 %s is 400 and nothing is saved", async (_what, body) => {
    const before = hub.system.records.readRows("srih_personalviews").length;
    const reply = await createView(hub, ME, body);
    expect(reply.status, reply.text).toBe(400);
    expect(hub.system.records.readRows("srih_personalviews")).toHaveLength(before);
  });

  it("fr_021 a list holds at most 50 views of one user", async () => {
    const listId = "limit-list";
    for (let index = 0; index < 50; index += 1) await savedView(hub, ME, { ...newView(`Limit ${index}`), listId });
    const reply = await createView(hub, ME, { ...newView("Limit 50"), listId });
    expect(reply.status, reply.text).toBe(400);
  }, 120_000);
});
