// T018 (RS-28a for briefing rows, CR-F030-04, ADR-F030-04; FR-012, FS-AIG-04, NFR-SEC-L01): the AI Suggestion log accepts a briefing row from the log writer,
// create only, and refuses everything else: a user's own token, an update, a row with a value, a wrong field, a target that does not exist.
// The mock's rule is a copy, so this is early warning (NFR-INT-11); the evidence that the real store does the same is T-SBX-03, run by a person.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { briefingKey } from "../support/briefing-pack";
import { hubUserIdOf } from "../support/briefing-doors";
import { logWriterOf, storeAs } from "../helpers/ai-capture-door";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import type { NewAiSuggestionRow } from "../../connectors/record-store/port";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const subjectOf = (kind: string) => briefingKey().entries.find((entry) => entry.subjectKind === kind)!;
const rowFor = (kind: "person" | "organisation" | "issue", over: Partial<NewAiSuggestionRow> = {}): NewAiSuggestionRow => ({
  id: randomUUID(), targetRecord: `${kind}:${subjectOf(kind).subjectId}`, field: "briefing-pack.body", suggestedValue: "",
  sources: `interaction:${randomUUID()}`, time: "2026-12-01T00:00:00.000Z", user: hubUserIdOf("fiona-network-engager"), ...over,
});
const rowsHeld = () => system.records.readRows("srih_aisuggestions");

describe("RS-28a the log writer may create a briefing row for a person, an organisation or an issue", () => {
  it.each(["person", "organisation", "issue"] as const)("a %s target is accepted and the row takes the target's scope and sensitivity", async (kind) => {
    const { connector, context } = logWriterOf(system);
    const row = rowFor(kind);
    const written = await connector.createAiSuggestionRows(context, [row]);
    expect(written.status, JSON.stringify(written)).toBe("success");
    const stored = rowsHeld().find((candidate) => candidate.srih_aisuggestionid === row.id)!;
    expect(stored.srih_action ?? null).toBeNull();
    expect(stored.srih_suggestedvalue ?? "").toBe("");
    const target = system.records.readRow(kind === "person" ? "contacts" : kind === "organisation" ? "accounts" : "srih_issues", subjectOf(kind).subjectId)!;
    expect(stored.srih_scope).toEqual(target.srih_scope);
    expect(stored.srih_sensitivity).toEqual(target.srih_sensitivity);
  });

  it("a row with its action set at create (a confirm, an edit or a remove) is accepted", async () => {
    const { connector, context } = logWriterOf(system);
    for (const action of ["accepted", "edited", "rejected"] as const) {
      const row = rowFor("person", { action });
      expect((await connector.createAiSuggestionRows(context, [row])).status).toBe("success");
      expect(rowsHeld().find((candidate) => candidate.srih_aisuggestionid === row.id)!.srih_action).toBe(action);
    }
  });

  it("the same row sent again is not written twice", async () => {
    const { connector, context } = logWriterOf(system);
    const row = rowFor("person", { action: "accepted" });
    await connector.createAiSuggestionRows(context, [row]);
    const before = rowsHeld().length;
    const again = await connector.createAiSuggestionRows(context, [row]);
    expect(again.status).toBe("failure");
    expect(rowsHeld()).toHaveLength(before);
  });
});

describe("RS-28a refuses every other write, and raises the event", () => {
  const refusedWrites: Array<[string, () => NewAiSuggestionRow]> = [
    ["a value (no AI text is ever logged)", () => rowFor("person", { suggestedValue: "An AI sentence." })],
    ["another field", () => rowFor("person", { field: "summary" })],
    ["a target that does not exist", () => rowFor("person", { targetRecord: `person:${randomUUID()}` })],
    ["a target kind the rule does not know", () => rowFor("person", { targetRecord: `position:${subjectOf("person").subjectId}` })],
    ["a person named as the suggested person", () => rowFor("person", { suggestedPerson: subjectOf("person").subjectId })],
  ];
  it.each(refusedWrites)("%s", async (_name, make) => {
    const { connector, context } = logWriterOf(system);
    const row = make();
    const before = rowsHeld().length;
    const written = await connector.createAiSuggestionRows(context, [row]);
    expect(written.status).toBe("failure");
    expect(rowsHeld()).toHaveLength(before);
  });

  it("a user's own token never writes the log, for the same row", async () => {
    const user = hubUserIdOf("fiona-network-engager");
    const { connector, context } = storeAs(system, user);
    const row = rowFor("person");
    const written = await connector.createRecord(context, "ai-suggestion", { targetRecord: row.targetRecord, field: row.field, suggestedValue: "", sources: row.sources, time: row.time, user }, row.id);
    expect(written.status).toBe("failure");
    expect(rowsHeld().some((candidate) => candidate.srih_aisuggestionid === row.id)).toBe(false);
  });

  it("an update of a briefing row is refused, with the outcome set or not, so a row is only ever created", async () => {
    const { connector, context } = logWriterOf(system);
    const proposal = rowFor("person");
    const confirmed = rowFor("person", { action: "accepted" });
    await connector.createAiSuggestionRows(context, [proposal, confirmed]);
    for (const row of [proposal, confirmed]) {
      const set = await connector.setAiSuggestionOutcomes(context, [{ id: row.id, action: "rejected", emptied: true }]);
      expect(set.status).toBe("failure");
    }
    expect(rowsHeld().find((candidate) => candidate.srih_aisuggestionid === proposal.id)!.srih_action ?? null).toBeNull();
    expect(rowsHeld().find((candidate) => candidate.srih_aisuggestionid === confirmed.id)!.srih_action).toBe("accepted");
  });
});

describe("F-020's own rows are unchanged by the extension", () => {
  it("a capture-item row that names no capture item is still refused", async () => {
    const { connector, context } = logWriterOf(system);
    const written = await connector.createAiSuggestionRows(context, [rowFor("person", { targetRecord: `capture-item:${randomUUID()}` })]);
    expect(written.status).toBe("failure");
  });
});
