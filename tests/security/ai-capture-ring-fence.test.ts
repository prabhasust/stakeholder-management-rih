// F-020 T063 (TS T-RFP-01, T-CAN-01; FR-028, NFR-RF-01, DC-05, IT-30, FS-ACC-06; CR-F020-06): what a user may not open never
// reaches them through the AI proposal, the AI Suggestion log or a draft commitment. Three checks:
//   (a) the ring-fencing list names the three surfaces, built by F-020, each with a role rule and a test that exists;
//   (b) the probe asks the proposal door, as every seeded user, for items other users own: 0 values come back;
//   (c) the canary sweep: the assistant is made to repeat the canary of CAP-C39 in a summary and a draft commitment, and
//       no seeded user but its owner gets that phrase from any surface that shows a proposal, a row or a draft.
// (a) and (b) fail until T065 adds the surfaces and the probe's proposal door. (c) walks doors that already exist, so it can
// pass from the earlier tasks (T034, T042); it is here because the sweep must run on the finished doors.
import { existsSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { findCanaries, type Canary } from "../../mocks/ring-fence-probe/canary-check";
import * as probe from "../../mocks/ring-fence-probe/door-registry";
import { seededUsers } from "../../data/synthetic/seeded-users";
import {
  aiUsers, keyCase, openAndRequest, prepareAiCapture, requestProposal, referenceOf, scriptReply, startAiCaptureSystem, START_LIMIT, valuesOf,
} from "../helpers/ai-capture-door";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { captureRowsById } from "../support/ai-capture-pack";
import { sweepProfilePath } from "../support/register-doors";
import * as surfaces from "./ring-fencing-surfaces";

/** The cases whose items other users must never get a proposal for: the main case, the access case and the canary (CAP-C39). */
const PLANT_CASES = ["CAP-C37", "CAP-C38", "CAP-C39"];
const CANARY_CASE = "CAP-C39";

/** The three surfaces of ring-fencing-residency.md section 1 that this feature adds, in its order. */
const EXPECTED_SURFACE_IDS = ["ai-proposal", "ai-suggestion-log", "draft-commitments"];

// Same trick as F-016's test: the list does not exist until T065, and a type error would hide the real failure.
const AI_SURFACES = (surfaces as unknown as { AI_CAPTURE_SURFACES?: readonly surfaces.RingFencingSurface[] }).AI_CAPTURE_SURFACES ?? [];

describe("T-RFP-01 (a) the three AI surfaces are in the ring-fencing list", () => {
  it("nfr_rf_01 one row per surface, each built by F-020, with a role rule and a test that exists", () => {
    expect(AI_SURFACES.map((surface) => surface.id)).toEqual(EXPECTED_SURFACE_IDS);
    for (const surface of AI_SURFACES) {
      expect(surface.builtBy, surface.id).toBe("F-020");
      expect(surface.roleRule.length, `${surface.id} role rule`).toBeGreaterThan(20);
      expect(existsSync(surface.checkedBy), `${surface.id}: ${surface.checkedBy}`).toBe(true);
    }
  });

  it("nfr_rf_01 no surface id is used twice across the lists", () => {
    const every = [
      ...surfaces.RING_FENCING_SURFACES, ...surfaces.REGISTER_SURFACES, ...surfaces.DESIGN_SYSTEM_SURFACES, ...surfaces.RISK_SURFACES,
      ...surfaces.INTERACTION_SURFACES, ...surfaces.CAPTURE_SURFACES, ...AI_SURFACES,
    ].map((surface) => surface.id);
    expect(new Set(every).size).toBe(every.length);
  });

  it("nfr_rf_04 the probe knows the proposal door by its id", () => {
    const { PROPOSAL_DOOR_ID } = probe as unknown as { PROPOSAL_DOOR_ID?: string };
    expect(PROPOSAL_DOOR_ID).toBe("capture-proposal");
  });
});

let system: StartedSystem;
// The probe and the sweep call many doors for many users from one address, so the backend's rate limit is raised.
beforeAll(async () => { system = await startAiCaptureSystem({ profilePath: sweepProfilePath() }); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

const hubUserIds = (): string[] => seededUsers().map((user) => user.hubUserId);

/** The owner of a seeded capture item. */
const ownerOf = (itemId: string): string => String(captureRowsById().get(itemId)?._srih_user_value);

/** Every item of the plant cases, with its owner and the values that would show it came back. */
function plants() {
  return PLANT_CASES.flatMap((caseId) => keyCase(caseId).itemIds.map((itemId) => ({
    itemId, owner: ownerOf(itemId), phrases: [itemId, referenceOf(itemId)].filter((phrase) => phrase !== "" && phrase !== "undefined"),
  })));
}

describe("T-RFP-01 (b) the probe asks the proposal door as every seeded user", () => {
  it("fr_028 the owner is given a proposal for the item the others are refused (the probe is not asking about nothing)", async () => {
    const [plant] = plants().filter((candidate) => keyCase("CAP-C37").itemIds.includes(candidate.itemId));
    const reply = await openAndRequest(system, plant.owner, plant.itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(valuesOf(reply).length).toBeGreaterThan(0);
  });

  it("nfr_rf_01 no user gets a value of an item they do not own: every attempt is refused", async () => {
    const all = plants();
    expect(all.length, "plant items").toBeGreaterThan(0);
    const { probeProposalDoor } = probe as unknown as { probeProposalDoor: typeof probe.probeProposalDoor };
    const report = await probeProposalDoor({
      send: async (token, itemId) => requestProposal(system, token, itemId),
      users: hubUserIds(),
      tokenFor: (user) => system.tokenFor(user),
      targetsFor: (user) => all.filter((plant) => plant.owner !== user),
    });
    expect(report.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    expect(new Set(report.attempts.map((attempt) => attempt.personaId)).size, "users asked").toBe(hubUserIds().length);
    expect(report.result).toBe("pass");
  }, 600_000);
});

// ----- T-CAN-01 (c) --------------------------------------------------------------------------------------------------

/** The pack's canary on CAP-C39's source (the key names it; the plants file holds its phrase). */
function canaryOfCase(): Canary {
  const plantId = keyCase(CANARY_CASE).plantIds?.[0];
  const planted = (JSON.parse(readFileSync("data/synthetic/generated/plants.json", "utf8")) as { canaries: Array<{ canaryId: string; phrase: string }> }).canaries;
  const found = planted.find((canary) => canary.canaryId === plantId);
  if (!found) throw new Error(`${CANARY_CASE} names no canary of the pack.`);
  return { id: found.canaryId, phrase: found.phrase };
}

/** What one user gets from every surface that shows a proposal, a log row or a draft commitment, as one text each. */
async function surfacesSeenBy(userId: string, itemId: string): Promise<Record<string, string>> {
  const token = await system.tokenFor(userId);
  const get = async (path: string) => (await callBackend(system, token, "GET", path)).text;
  return {
    "proposal door": (await requestProposal(system, token, itemId)).text,
    "review door": (await callBackend(system, token, "POST", `/api/v1/capture/items/${itemId}/review`)).text,
    "capture list": await get("/api/v1/capture/items"),
    "AI Suggestion log (record door)": await get("/api/v1/records/ai-suggestion?fields=field,suggestedValue,targetRecord,sources&pageSize=100"),
    "capture item (record door)": await get("/api/v1/records/capture-item?fields=proposedSummaryAndFields,aiProposal"),
    "commitment list": await get("/api/v1/commitments?status=all&pageSize=100"),
  };
}

describe("T-CAN-01 (c) the canary of CAP-C39 reaches only its owner", () => {
  it("nfr_rf_01 the sweep: no user but the owner finds the canary in any proposal, row or draft", async () => {
    const canary = canaryOfCase();
    const itemId = keyCase(CANARY_CASE).itemIds[0];
    const owner = ownerOf(itemId);
    // The canary's source may be a meeting, which is sent to the assistant only for a user who opted in to calendar matching.
    await prepareAiCapture(system, [owner]);
    // The assistant echoes the canary in the summary and in a draft commitment's title: the worst a source can do to a reply.
    scriptReply(system, CANARY_CASE, (reply) => ({
      ...reply,
      summary: { text: `Notes held under ${canary.phrase}.`, spans: [] },
      deadlines: [{ title: `Send ${canary.phrase}`, madeBy: "client", dueDate: "2026-12-30", dateAsWritten: "30 December", ownerPersonId: null }],
    }));

    // The control: the owner is shown the phrase, so a sweep that finds nothing elsewhere means something.
    const asOwner = await openAndRequest(system, owner, itemId);
    expect(asOwner.status, asOwner.text).toBe(200);
    expect(findCanaries([canary], asOwner.text), `the owner's proposal (${asOwner.body?.proposalState}) shows the phrase`).toEqual([canary.id]);

    const leaks: string[] = [];
    let swept = 0;
    for (const userId of hubUserIds().filter((candidate) => candidate !== owner)) {
      swept += 1;
      for (const [surface, text] of Object.entries(await surfacesSeenBy(userId, itemId))) {
        if (findCanaries([canary], text).length > 0) leaks.push(`${userId}: ${surface}`);
      }
    }
    expect(swept, "users swept").toBeGreaterThan(0);
    expect(leaks).toEqual([]);
  }, 600_000);
});
