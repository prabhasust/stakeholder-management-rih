// What F-033's OneNote tests do on a started system as one seeded engager: import pages through the BFF, and look at what the
// store holds afterwards. The users and pages are the notes pack's (data/synthetic/seeds/sys-005.json). Test code only.
import { randomUUID } from "node:crypto";
import { validateResponse } from "./contract-validator";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";

export const MIGRATION_CONTRACT = "specs/033-migration-import-and-knowledge/contracts/migration-bff.openapi.yaml";
/** The first engager of the notes pack: owns NB-ENGAGER-A (five pages) and NB-ACCESS-TEST. */
export const OWNER_A = "0e5a1000-0000-5000-8000-52ba8824e709";
/** The second engager: owns NB-ENGAGER-B (five pages, one with only an image, one injection trap). */
export const OWNER_B = "0e5a1000-0000-5000-8000-765948ae7c71";
/** An engager who owns no notebook of the pack. */
export const STRANGER = "0e5a1000-0000-5000-8000-9b784b6b1b6d";

export const notesOf = (system: StartedSystem) => system.notesWorkbooks.notes;
/** The OneNote items held: the seed's own email and meeting items are not the import's and are left out. */
export const heldItems = (system: StartedSystem) => system.records.readRows("srih_captureitems").filter((row) => row.srih_sourcetype === "onenote-page");
export const itemsOf = (system: StartedSystem, owner: string) => heldItems(system).filter((row) => row._srih_user_value === owner);

/** The records store and the notes mock back to their seeds. */
export function resetNotes(system: StartedSystem): void {
  system.records.reset();
  notesOf(system).mock.resetRun(notesOf(system).runId);
}

export async function importStep(system: StartedSystem, userId: string, body: unknown): Promise<DoorReply> {
  return callBackend(system, await system.tokenFor(userId), "POST", "/api/v1/onenote/imports", { body, headers: { "idempotency-key": randomUUID() } });
}

export interface ImportTotal {
  created: number;
  skipped: Array<{ pageRef: string; reason: string }>;
  notImported: Array<{ pageRef: string; reason: string }>;
  calls: number;
}

/** Calls the import door as the web app does: the same choice again, with the cursor each reply gave, until `next` is null. */
export async function importAll(system: StartedSystem, userId: string, choice: object): Promise<ImportTotal> {
  const total: ImportTotal = { created: 0, skipped: [], notImported: [], calls: 0 };
  let cursor: string | undefined;
  do {
    let reply = await importStep(system, userId, cursor === undefined ? choice : { ...choice, cursor });
    // The notes mock allows 30 requests a second per user; a step answered 429 is sent again after a pause, as the web app does.
    for (let waits = 0; reply.status === 429 && waits < 5; waits += 1) {
      await new Promise((resume) => setTimeout(resume, 1_100));
      reply = await importStep(system, userId, cursor === undefined ? choice : { ...choice, cursor });
    }
    if (reply.status !== 200) throw new Error(`The import step answered ${reply.status}: ${reply.text}`);
    const differences = validateResponse(MIGRATION_CONTRACT, "/api/v1/onenote/imports", "post", 200, reply.body);
    if (differences.length > 0) throw new Error(`The import reply is not the contract's: ${differences.join("; ")}`);
    total.created += reply.body.created;
    total.skipped.push(...reply.body.skipped);
    total.notImported.push(...reply.body.notImported);
    total.calls += 1;
    cursor = reply.body.next ?? undefined;
  } while (cursor !== undefined && total.calls < 20);
  return total;
}
