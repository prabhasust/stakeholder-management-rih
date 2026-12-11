// F-020 T056 (TS T-SEN-05 refusal, T-SEN-07; FR-023, FS-AIC-05, FS-AIG-01, FS-ACC-08, NFR-PRV-01; rules SM-02, SM-03; DEC-F020-11,
// DEC-F020-16): outside a simulation, sentiment cannot be switched to Suggest, whatever is entered.
// The hub runs here with a profile whose mode is `simulated` and whose environment is `sandbox`: the system can only run on mock
// tokens, but the gate asks for the environment too, so this is not a simulation. A `live` profile cannot be loaded in this build
// (F-002 refuses it), so that environment is not run; the gate reads the same two settings.
// For each request below: 422 `privacy_sign_off_required` on the field `privacySignOff`, the row unchanged, and one refusal logged.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { callHub } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  fieldModeRowsOf, profileInEnvironment, putSentiment, readSentiment, refusalEntries, SIGN_OFF, HUB_ADMINISTRATOR,
} from "../helpers/ai-capture-sentiment";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileInEnvironment("sandbox") }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const REQUESTS: Array<[string, Record<string, unknown>]> = [
  ["no sign-off", {}],
  ["a complete sign-off", { privacySignOff: SIGN_OFF }],
  ["a sign-off dated today", { privacySignOff: { ...SIGN_OFF, date: new Date().toISOString().slice(0, 10) } }],
  ["a reference that looks released", { privacySignOff: { ...SIGN_OFF, reference: "RELEASED-PRIVACY-REVIEW-2026-0001" } }],
  ["a sign-off with an empty part", { privacySignOff: { ...SIGN_OFF, signer: "" } }],
  ["a sign-off that is not an object", { privacySignOff: "signed" }],
];

describe("T-SEN-05, T-SEN-07 SM-02, SM-03 outside a simulation Suggest is refused", () => {
  it("fr_023 the control: the hub runs and the default is still off", async () => {
    const read = await readSentiment(system);
    expect(read.status, read.text).toBe(200);
    expect(read.json().mode).toBe("off");
  });

  it.each(REQUESTS)("fr_023 Suggest with %s is 422 privacy_sign_off_required, nothing changes, and the refusal is logged", async (_name, extra) => {
    const before = refusalEntries(system).length;
    const refused = await putSentiment(system, "suggest", extra);
    expect([refused.status, refused.json().type, refused.json().field], refused.text).toEqual([422, "urn:srih:problem:privacy_sign_off_required", "privacySignOff"]);
    expect(refused.json().detail, "the words say nothing of what was entered").not.toContain(SIGN_OFF.reference);

    expect(fieldModeRowsOf(system, "sentiment"), "no row was made or changed").toHaveLength(0);
    expect((await readSentiment(system)).json().mode).toBe("off");
    const logged = refusalEntries(system).slice(before);
    expect(logged, "one refusal in the access log").toHaveLength(1);
    expect(logged[0]).toMatchObject({ srih_actinguser: HUB_ADMINISTRATOR, srih_outcome: "refused" });
    expect(JSON.stringify(logged[0]), "what was entered is not in the log").not.toContain(SIGN_OFF.signer);
  });

  it("fr_023 the refusal holds after the setting was Off by an earlier change, and for each sign-off in turn", async () => {
    expect((await putSentiment(system, "off")).status).toBe(200);
    for (const [, extra] of REQUESTS.slice(0, 2)) expect((await putSentiment(system, "suggest", extra)).status).toBe(422);
    expect(fieldModeRowsOf(system, "sentiment")[0]).toMatchObject({ srih_mode: "off" });
  });

  it("fr_023 only sentiment is gated: another field is switched in the same hub", async () => {
    const token = await system.tokenFor(HUB_ADMINISTRATOR);
    const changed = await callHub(system, "PUT", "/api/v1/ai/field-modes/capture-item/topics", token, { mode: "suggest" });
    expect(changed.status, changed.text).toBe(200);
  });

  it("fr_023 off and auto are not the gate's: off is 200 and auto stays 422 auto_not_available", async () => {
    expect((await putSentiment(system, "off")).status).toBe(200);
    const auto = await putSentiment(system, "auto", { privacySignOff: SIGN_OFF });
    expect([auto.status, auto.json().type]).toEqual([422, "urn:srih:problem:auto_not_available"]);
  });
});
