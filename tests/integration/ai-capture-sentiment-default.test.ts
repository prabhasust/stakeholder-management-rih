// F-020 T056 (TS T-SEN-04, T-SEN-05 allowed case, T-SEN-06; FR-023, FS-AIC-05, FS-AIG-01, FS-ACC-08, NFR-PRV-01; rules SM-01 to SM-05):
// sentiment is Off in a new hub, and in a simulation (profile `simulated` in `developer`) the administrator may switch it on.
//   SM-01 no row reads `off` (also after a row is removed); every other capture field reads `suggest`; the proposal door does not
//         ask the assistant for sentiment while it is Off
//   SM-02 in simulation Suggest is allowed with no sign-off, or with one (signer, date, reference): 200, no release needed, and the
//         three columns are stored on the row
//   SM-03 a sign-off with an empty or malformed part is 400, and the setting is unchanged
//   SM-04 every change writes the settings-change entry: who, old and new value hashes, and the sign-off reference
//   SM-05 `auto` is still 422
// The refusals outside simulation are in tests/security/ai-capture-sentiment-signoff.test.ts.
// Written before the code (T057): it fails until the routes know the default and the sign-off.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { aiUsers, itemOwnedBy, openAndRequest, sentRequests, startAiCaptureSystem, START_LIMIT, valuesOfField } from "../helpers/ai-capture-door";
import {
  fieldModeRowsOf, putSentiment, readSentiment, SENTIMENT_KEY, sentimentEntries, SIGN_OFF, valueHash, HUB_ADMINISTRATOR,
} from "../helpers/ai-capture-sentiment";
import { callHub } from "../helpers/assistant-ask";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1 } = aiUsers();
const OTHER_FIELDS = ["summary", "topics", "people", "organisations", "roles", "deadlines"];
beforeEach(() => {
  system.records.reset();
  system.assistant.reset();
  system.assistant.setFault("none");
});

describe("T-SEN-04 SM-01 sentiment is Off in a new hub", () => {
  it("fr_023 a hub with no row reads sentiment as off, and every other capture field as suggest", async () => {
    const read = await readSentiment(system);
    expect(read.status, read.text).toBe(200);
    expect(read.json()).toEqual({ table: "capture-item", column: "sentiment", mode: "off" });
    for (const column of OTHER_FIELDS) {
      const other = await callHub(system, "GET", `/api/v1/ai/field-modes/capture-item/${column}`, await system.tokenFor(U1));
      expect(other.json(), column).toEqual({ table: "capture-item", column, mode: "suggest" });
    }
  });

  it("fr_023 the row set to off, and then removed, both read off", async () => {
    expect((await putSentiment(system, "suggest")).status).toBe(200);
    expect((await putSentiment(system, "off")).status).toBe(200);
    expect((await readSentiment(system)).json().mode).toBe("off");

    const [row] = fieldModeRowsOf(system, "sentiment");
    expect(row, "the change made a row").toBeDefined();
    system.records.removeRow("srih_aifieldmodes", String(row.srih_aifieldmodeid));
    expect(fieldModeRowsOf(system, "sentiment")).toHaveLength(0);
    expect((await readSentiment(system)).json()).toEqual({ table: "capture-item", column: "sentiment", mode: "off" });
  });

  it("fr_023 with sentiment Off the assistant is not asked for it, and U1, who holds the column profile, is shown none", async () => {
    const reply = await openAndRequest(system, U1, itemOwnedBy("CAP-C37", U1));
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.proposalState).toBe("shown");
    expect(sentRequests(system)[0].requestedFields).not.toContain("sentiment");
    expect(sentRequests(system)[0].requestedFields).toEqual(expect.arrayContaining(["summary", "topics"]));
    expect(valuesOfField(reply, "sentiment")).toEqual([]);
  });
});

describe("T-SEN-05 SM-02 in a simulation the administrator may switch sentiment on", () => {
  it("fr_023 Suggest with no sign-off is 200 and the mode reads suggest at once", async () => {
    const changed = await putSentiment(system, "suggest");
    expect(changed.status, changed.text).toBe(200);
    expect(changed.json()).toMatchObject({ table: "capture-item", column: "sentiment", mode: "suggest", approvedBy: HUB_ADMINISTRATOR });
    expect((await readSentiment(system)).json().mode).toBe("suggest");
  });

  it("fr_023 once switched on, the next request asks for sentiment, with no restart", async () => {
    expect((await putSentiment(system, "suggest", { privacySignOff: SIGN_OFF })).status).toBe(200);
    const reply = await openAndRequest(system, U1, itemOwnedBy("CAP-C37", U1));
    expect(reply.status, reply.text).toBe(200);
    expect(sentRequests(system)[0].requestedFields).toContain("sentiment");
    expect(valuesOfField(reply, "sentiment")).toHaveLength(1);
  });
});

describe("T-SEN-06 SM-02 to SM-05 the sign-off recorded in simulation", () => {
  it("fr_023 with a complete sign-off: 200, the three columns stored, and the entry holds who, the hashes and the reference", async () => {
    const before = sentimentEntries(system).length;
    const changed = await putSentiment(system, "suggest", { privacySignOff: SIGN_OFF });
    expect(changed.status, changed.text).toBe(200);

    const [row] = fieldModeRowsOf(system, "sentiment");
    expect(row).toMatchObject({ srih_mode: "suggest", srih_privacysignoffsigner: SIGN_OFF.signer, srih_privacysignoffreference: SIGN_OFF.reference });
    expect(String(row.srih_privacysignoffdate).slice(0, 10)).toBe(SIGN_OFF.date);

    const [entry, ...more] = sentimentEntries(system).slice(before);
    expect(more, "one entry for one change").toEqual([]);
    expect(entry).toMatchObject({
      srih_outcome: "allowed", srih_actinguser: HUB_ADMINISTRATOR, srih_settingkey: SENTIMENT_KEY,
      srih_oldvaluehash: valueHash("off"), srih_newvaluehash: valueHash("suggest"),
    });
    expect(String(entry.srih_detail), "the reference is in the entry's detail").toContain(SIGN_OFF.reference);
    expect(Date.now() - Date.parse(String(entry.createdon)), "when").toBeLessThan(60_000);
    // The signer's name is a person's name: it is kept on the row and not copied into the log.
    expect(JSON.stringify(entry)).not.toContain(SIGN_OFF.signer);
  });

  it.each([
    ["an empty signer", { ...SIGN_OFF, signer: "" }],
    ["an empty reference", { ...SIGN_OFF, reference: "" }],
    ["an empty date", { ...SIGN_OFF, date: "" }],
    ["a date that is not a date", { ...SIGN_OFF, date: "2026-02-30" }],
    ["a missing part", { signer: SIGN_OFF.signer, date: SIGN_OFF.date }],
    ["an extra property", { ...SIGN_OFF, approved: true }],
    ["a signer over 200 characters", { ...SIGN_OFF, signer: "S".repeat(201) }],
  ])("fr_023 a sign-off with %s is 400 field privacySignOff, and nothing changes", async (_name, signOff) => {
    const before = sentimentEntries(system).length;
    const refused = await putSentiment(system, "suggest", { privacySignOff: signOff });
    expect([refused.status, refused.json().field], refused.text).toEqual([400, "privacySignOff"]);
    expect((await readSentiment(system)).json().mode).toBe("off");
    expect(fieldModeRowsOf(system, "sentiment")).toHaveLength(0);
    expect(sentimentEntries(system).slice(before).filter((entry) => entry.srih_outcome === "allowed"), "no change was logged as made").toEqual([]);
  });

  it("fr_023 a sign-off on any other field, or with off, is 400 and nothing is stored", async () => {
    const token = await system.tokenFor(HUB_ADMINISTRATOR);
    const other = await callHub(system, "PUT", "/api/v1/ai/field-modes/capture-item/topics", token, { mode: "suggest", privacySignOff: SIGN_OFF });
    expect([other.status, other.json().field]).toEqual([400, "privacySignOff"]);
    const off = await putSentiment(system, "off", { privacySignOff: SIGN_OFF });
    expect([off.status, off.json().field]).toEqual([400, "privacySignOff"]);
    expect(system.records.readRows("srih_aifieldmodes")).toHaveLength(0);
  });

  it.each([
    ["without a sign-off", {}],
    ["with a complete sign-off", { privacySignOff: SIGN_OFF }],
  ])("fr_023 auto %s is still 422 auto_not_available, and the mode is unchanged", async (_name, extra) => {
    const refused = await putSentiment(system, "auto", extra);
    expect([refused.status, refused.json().type]).toEqual([422, "urn:srih:problem:auto_not_available"]);
    expect((await readSentiment(system)).json().mode).toBe("off");
    expect(fieldModeRowsOf(system, "sentiment")).toHaveLength(0);
  });
});
