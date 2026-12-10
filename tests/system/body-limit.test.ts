// T005 (TS-10 limit part; FR-013; CR-F016-05). The backend reads at most 4,000 characters of JSON on every route that
// takes a body. The two interaction form writes, `createInteraction` and `updateInteraction`, carry the four text
// fields (summary, notes, decisions, outcomes, stakeholder views) and so take up to 32,000 characters, and no other
// route does. Written first: it fails until T009 gives those two routes their own limit.
//
// "Accepted" here means the limit lets the body through: the door then answers for its own reasons (T022 builds the
// handlers), so the test checks the answer is not the body-limit refusal and that the route exists. An answer of 404
// is a route that does not exist yet, not an accepted body.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
let token: string;
beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  const engager = seededUsers().find((user) => user.roles.includes("engager") && user.scopes.includes("network"));
  if (!engager) throw new Error("The seeded users hold no engager with the network scope.");
  token = await system.tokenFor(engager.hubUserId);
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** A JSON object of exactly this many characters in all, one text field padded to fit. */
function bodyOfLength(total: number): string {
  const shell = JSON.stringify({ notes: "" });
  return JSON.stringify({ notes: "x".repeat(total - shell.length) });
}

const SOME_INTERACTION_ID = "5eed0003-0000-4000-8000-000000000101";
const FORM_WRITES: Array<{ name: string; method: string; path: string }> = [
  { name: "createInteraction", method: "POST", path: "/api/v1/interactions" },
  { name: "updateInteraction", method: "PATCH", path: `/api/v1/interactions/${SOME_INTERACTION_ID}` },
];

function namesBody(reply: DoorReply): boolean {
  return reply.status === 400 && reply.body?.field === "body";
}

describe("TS-10 the two interaction form writes take up to 32,000 characters", () => {
  for (const write of FORM_WRITES) {
    it(`fr_013 ${write.name}: 31,999 characters pass the limit, and the route exists`, async () => {
      const raw = bodyOfLength(31_999);
      expect(raw.length).toBe(31_999);
      const reply = await callBackend(system, token, write.method, write.path, { rawBody: raw, headers: { "idempotency-key": "t005-limit-accepted", "if-match": 'W/"1"' } });
      expect(reply.status, `${write.name} answered ${reply.text.slice(0, 120)}`).not.toBe(404);
      expect(namesBody(reply), "the body-limit refusal").toBe(false);
    });

    it(`fr_013 ${write.name}: 32,001 characters are refused 400 naming body`, async () => {
      const raw = bodyOfLength(32_001);
      expect(raw.length).toBe(32_001);
      const reply = await callBackend(system, token, write.method, write.path, { rawBody: raw, headers: { "idempotency-key": "t005-limit-refused", "if-match": 'W/"1"' } });
      expect(reply.status).toBe(400);
      expect(reply.body).toMatchObject({ type: "urn:srih:problem:bad_request", field: "body" });
    });
  }
});

describe("TS-10 every other route still refuses 4,001 characters", () => {
  it("fr_013 a record search body of 4,001 characters is refused 400 naming body", async () => {
    const reply = await callBackend(system, token, "POST", "/api/v1/records/issue/search", { rawBody: bodyOfLength(4_001) });
    expect(reply.status).toBe(400);
    expect(reply.body).toMatchObject({ field: "body" });
  });

  it("fr_013 a register write body of 4,001 characters is refused 400 naming body", async () => {
    const reply = await callBackend(system, token, "POST", "/api/v1/register/people", { rawBody: bodyOfLength(4_001), headers: { "idempotency-key": "t005-register-limit" } });
    expect(reply.status).toBe(400);
    expect(reply.body).toMatchObject({ field: "body" });
  });

  it("fr_013 a settings change body of 4,001 characters is refused 400", async () => {
    const reply = await callBackend(system, token, "PUT", "/api/v1/access/settings/access.ringFencedScopes", { rawBody: bodyOfLength(4_001), headers: { "if-match": 'W/"1"' } });
    expect(reply.status).toBe(400);
  });
});

// F-018 T012 (CR-F018-04 part D): a pasted note and a capture confirm have limits of their own. Escaping can triple a
// 4,000-character note, and a confirm carries a choice for each of up to 250 attachments.
const CAPTURE_LIMITS: Array<{ name: string; path: string; limit: number }> = [
  { name: "addNotesToCaptureInbox", path: "/api/v1/capture/notes", limit: 16_000 },
  { name: "confirmCaptureItem", path: `/api/v1/capture/items/${SOME_INTERACTION_ID}/confirm`, limit: 48_000 },
  { name: "saveToCaptureInbox", path: "/api/v1/capture/saves", limit: 4_000 },
];

describe("TS-10 the capture body limits", () => {
  for (const door of CAPTURE_LIMITS) {
    const send = (length: number) => callBackend(system, token, "POST", door.path, {
      rawBody: bodyOfLength(length), headers: { "idempotency-key": "5eed0018-0000-4000-8000-00000000000a", "if-match": 'W/"1"' },
    });

    it(`fr_033 ${door.name}: ${door.limit} characters pass the limit, and the route exists`, async () => {
      const reply = await send(door.limit);
      expect(reply.status, `${door.name} answered ${reply.text.slice(0, 120)}`).not.toBe(404);
      expect(namesBody(reply), "the body-limit refusal").toBe(false);
    });

    it(`fr_033 ${door.name}: one character more is refused 400 naming body`, async () => {
      const reply = await send(door.limit + 1);
      expect(reply.status).toBe(400);
      expect(reply.body).toMatchObject({ type: "urn:srih:problem:bad_request", field: "body" });
    });
  }
});
// The other interaction routes (confirm, removal, restore) take no body, so a body there is refused whatever its size;
// that is checked with each route, by T024 (confirm) and T034 (removal and restore), not here.
