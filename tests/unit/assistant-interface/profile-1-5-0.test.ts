// T003 (CR-F029-04; D4 of contracts/changes-to-other-features.md; FR-010, FR-023, NFR-SEC-A01): environment profile 1.5.0
// adds `identity.hubClientIds` (required, must hold the web client) and the optional `assistantInterface.approvedAssistants`.
// A 1.4.0 profile still loads. Synthetic ids only.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseEnvironmentProfile } from "../../../services/bff/src/config/environment-profile";

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the test changes nested fixture fields

const WEB_CLIENT = "00000000-0000-4000-8000-0000000000a1";
const OTHER_HUB_CLIENT = "00000000-0000-4000-8000-0000000000a2";
const ASSISTANT_A = "00000000-0000-4000-8000-0000000000c1";
const ASSISTANT_B = "00000000-0000-4000-8000-0000000000c2";

/** The 1.4.0 simulated fixture, moved to 1.5.0 with the web client as the one hub client. */
function profile15(change: (profile: Json) => void = () => undefined): Json {
  const profile = JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")) as Json;
  profile.schemaVersion = "1.5.0";
  profile.identity.hubClientIds = [WEB_CLIENT];
  change(profile);
  return profile;
}

describe("environment profile 1.5.0 hub clients (T-CTRD-01)", () => {
  it("loads a 1.5.0 profile whose hubClientIds holds the web client", () => {
    const profile = parseEnvironmentProfile(profile15((p) => { p.identity.hubClientIds = [WEB_CLIENT, OTHER_HUB_CLIENT]; }));
    expect(profile.identity.hubClientIds).toEqual([WEB_CLIENT, OTHER_HUB_CLIENT]);
    expect(profile.schemaVersion).toBe("1.5.0");
  });

  it("refuses a 1.5.0 profile with no hubClientIds", () => {
    expect(() => parseEnvironmentProfile(profile15((p) => { delete p.identity.hubClientIds; }))).toThrow(/hubClientIds/);
  });

  it("refuses a hubClientIds list without the web client, naming the setting and not the value", () => {
    const refused = () => parseEnvironmentProfile(profile15((p) => { p.identity.hubClientIds = [OTHER_HUB_CLIENT]; }));
    expect(refused).toThrow(/identity\.hubClientIds/);
    expect(refused).not.toThrow(new RegExp(OTHER_HUB_CLIENT));
  });

  it("refuses an empty, over-long or repeating list and an id that is not a client id", () => {
    for (const list of [[], Array.from({ length: 11 }, (_, index) => `hub-client-${index}`), [WEB_CLIENT, WEB_CLIENT], [WEB_CLIENT, "not a client id!"]]) {
      expect(() => parseEnvironmentProfile(profile15((p) => { p.identity.hubClientIds = list; })), JSON.stringify(list)).toThrow(/hubClientIds/);
    }
  });

  it("refuses hubClientIds and assistantInterface in a profile older than 1.5.0", () => {
    const older = (change: (p: Json) => void) => { const p = profile15(change); p.schemaVersion = "1.4.0"; return p; };
    // The schema says the version must be 1.5.0, in the same words it uses for trustStrip.
    expect(() => parseEnvironmentProfile(older(() => undefined))).toThrow(/schemaVersion/);
    expect(() => parseEnvironmentProfile(older((p) => { delete p.identity.hubClientIds; p.assistantInterface = { approvedAssistants: [] }; }))).toThrow(/schemaVersion/);
  });

  it("still loads a 1.4.0 profile that has neither setting", () => {
    const profile = JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")) as Json;
    expect(profile.schemaVersion).toBe("1.4.0");
    expect(parseEnvironmentProfile(profile).identity.hubClientIds).toBeUndefined();
  });
});

describe("environment profile 1.5.0 approved assistants (T-CTRD-01, T-AUTH-06)", () => {
  const approved = (...clients: Array<[string, string]>) => (p: Json) => {
    p.assistantInterface = { approvedAssistants: clients.map(([clientId, name]) => ({ clientId, name })) };
  };

  it("reads an absent assistantInterface as no approved assistants", () => {
    expect(parseEnvironmentProfile(profile15()).assistantInterface).toBeUndefined();
  });

  it("loads two approved assistants and an empty list", () => {
    const two = parseEnvironmentProfile(profile15(approved([ASSISTANT_A, "assistant-client-mock-a"], [ASSISTANT_B, "assistant-client-mock-b"])));
    expect(two.assistantInterface?.approvedAssistants.map((assistant) => assistant.clientId)).toEqual([ASSISTANT_A, ASSISTANT_B]);
    expect(parseEnvironmentProfile(profile15(approved())).assistantInterface?.approvedAssistants).toEqual([]);
  });

  it("refuses an approved assistant that is also a hub client, naming the setting and not the value", () => {
    const refused = () => parseEnvironmentProfile(profile15(approved([WEB_CLIENT, "web-stand-in"])));
    expect(refused).toThrow(/assistantInterface\.approvedAssistants/);
    expect(refused).not.toThrow(new RegExp(WEB_CLIENT));
  });

  it("refuses an approved assistant listed twice", () => {
    expect(() => parseEnvironmentProfile(profile15(approved([ASSISTANT_A, "assistant-one"], [ASSISTANT_A, "assistant-two"])))).toThrow(/assistantInterface\.approvedAssistants/);
  });

  it("refuses an approved assistant that F-039's Power App list names", () => {
    const profile = profile15(approved([ASSISTANT_A, "assistant-client-mock-a"]));
    expect(() => parseEnvironmentProfile(profile, { powerAppClientIds: [ASSISTANT_A] })).toThrow(/assistantInterface\.approvedAssistants/);
    expect(() => parseEnvironmentProfile(profile, { powerAppClientIds: ["srih-sim-power-app"] })).not.toThrow();
  });

  it("refuses more than 10 assistants, a name outside a-z 0-9 and hyphen, and an unknown field", () => {
    const eleven = Array.from({ length: 11 }, (_, index): [string, string] => [`assistant-id-${index}`, `assistant-${index}`]);
    expect(() => parseEnvironmentProfile(profile15(approved(...eleven)))).toThrow(/assistantInterface/);
    expect(() => parseEnvironmentProfile(profile15(approved([ASSISTANT_A, "Bad Name"])))).toThrow(/assistantInterface/);
    expect(() => parseEnvironmentProfile(profile15((p) => { p.assistantInterface = { approvedAssistants: [], extra: true }; }))).toThrow(/assistantInterface/);
  });
});
