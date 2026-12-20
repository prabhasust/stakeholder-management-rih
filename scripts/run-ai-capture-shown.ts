// F-020 T087 (FR-039, FR-024, SYN section 10.3): drives every case of the AI capture answer key, for every user the key gives
// an expectation, through the proposal door of a started system (simulated mode, the assistant mock) and writes what the hub
// showed to `data/synthetic/generated/ai-capture-shown.json`. `npm run score:ai-capture` scores that file against the key.
//
//   npm run run:ai-capture-shown
//
// The file says `source: "mock"`, so a score made from it is labelled "simulated: proves the scoring only".
// Why Vitest runs this: it starts the system with the same helpers as the integration tests, and those helpers import Vitest.
// The name does not end in `.test.ts`, so `npm test` never collects it; `scripts/vitest.ai-capture-shown.config.ts` does.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  copyItemTo, itemOwnedBy, keyFormOf, openAndRequest, prepareAiCapture, startAiCaptureSystem, START_LIMIT, valuesOf, type ShownValue,
} from "../tests/helpers/ai-capture-door";
import { profileWithBackendRateLimit } from "../tests/helpers/assistant-ask";
import type { StartedSystem } from "../tests/helpers/started-system";
import { aiKey, type AiKeyCase } from "../tests/support/ai-capture-pack";

const SHOWN_PATH = "data/synthetic/generated/ai-capture-shown.json";
const RUN_LIMIT = 30 * 60 * 1000;

interface ShownProposal { caseId: string; hubUserId: string; rows: Array<{ field: string; value: string }> }

/** A shown value in the key's own form: the field and the text the key holds for it. */
function rowOf(shown: ShownValue): { field: string; value: string } {
  const form = keyFormOf(shown);
  return { field: shown.field, value: form.slice(form.indexOf("|") + 1) };
}

function ownsItem(entry: AiKeyCase, hubUserId: string): boolean {
  try {
    itemOwnedBy(entry.caseId, hubUserId);
    return true;
  } catch {
    return false;
  }
}

/** The item this user holds for the case. A user the pack gave no item is given a copy of an owner's email, as if it were forwarded. */
async function itemFor(system: StartedSystem, entry: AiKeyCase, hubUserId: string): Promise<string | undefined> {
  if (ownsItem(entry, hubUserId)) return itemOwnedBy(entry.caseId, hubUserId);
  // Only an email can be copied to another mailbox; a meeting the user does not hold is left out of the run.
  const owner = entry.perUser.find((candidate) => ownsItem(entry, candidate.hubUserId));
  if (entry.sourceKind !== "email" || owner === undefined) return undefined;
  try {
    return await copyItemTo(system, entry.caseId, owner.hubUserId, hubUserId);
  } catch {
    // A user whose role has no capture cannot save the copy: the hub shows that user nothing, so there is nothing to score.
    return undefined;
  }
}

/** What the hub showed this user for the case: the rows of a shown proposal, none for any other state. */
async function shownFor(system: StartedSystem, entry: AiKeyCase, hubUserId: string): Promise<ShownProposal | undefined> {
  const itemId = await itemFor(system, entry, hubUserId);
  if (itemId === undefined) return undefined;
  const reply = await openAndRequest(system, hubUserId, itemId);
  return { caseId: entry.caseId, hubUserId, rows: reply.status === 200 ? valuesOf(reply).map(rowOf) : [] };
}

let system: StartedSystem;
// The run is one caller asking for hundreds of proposals, which the hub's own rate limit would throttle (it has its own tests).
beforeAll(async () => { system = await startAiCaptureSystem({ profilePath: profileWithBackendRateLimit(10_000) }); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

it("writes what the hub showed every user for every case", async () => {
  await prepareAiCapture(system);
  const proposals: ShownProposal[] = [];
  // A pasted note is never sent to the assistant (FR-004), so it has nothing to show or score.
  for (const entry of aiKey().cases.filter((candidate) => candidate.sourceKind !== "note")) {
    for (const { hubUserId } of entry.perUser) {
      const shown = await shownFor(system, entry, hubUserId);
      if (shown !== undefined) proposals.push(shown);
    }
  }
  expect(proposals.length, "proposals shown").toBeGreaterThan(0);
  mkdirSync(dirname(SHOWN_PATH), { recursive: true });
  writeFileSync(SHOWN_PATH, `${JSON.stringify({ source: "mock", proposals }, null, 2)}\n`);
}, RUN_LIMIT);
