// F-017 mid-build decision 3: a lookup keyed by outside text (a token's `oid`, an engine event's person id) reads the
// map's own entries only. A key such as `constructor` must find nothing, never a value every object inherits.
import { describe, expect, it } from "vitest";
import { seededUserOfPerson } from "../../mocks/outlook-mail/access-rules";
import { createSimulatedOutlookTokens } from "../../scripts/simulated-access-services";

const INHERITED_NAMES = ["constructor", "toString", "__proto__", "hasOwnProperty"];

describe("own-key lookups", () => {
  it.each(INHERITED_NAMES)("gives no mail or calendar run token to the oid %s", (oid) => {
    const outlook = { mail: { tokens: { "user-1": "mail-run-token" } }, calendar: { tokens: { "user-1": "calendar-run-token" } } };
    const tokens = createSimulatedOutlookTokens("simulated", outlook as unknown as Parameters<typeof createSimulatedOutlookTokens>[1]);
    expect(tokens?.mailTokenFor({ oid })).toBeUndefined();
    expect(tokens?.calendarTokenFor({ oid })).toBeUndefined();
    expect(tokens?.mailTokenFor({ oid: "user-1" })).toBe("mail-run-token");
  });

  it.each(INHERITED_NAMES)("finds no seeded user for the engine person id %s", (personId) => {
    expect(seededUserOfPerson({ personId, address: "someone@gov-sim.example" })).toBeUndefined();
  });
});
