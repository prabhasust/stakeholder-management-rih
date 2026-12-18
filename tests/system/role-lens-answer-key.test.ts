// T029 (TS-08; FR-009, FR-010, NFR-RF-01, SC-001, SC-002): the whole answer key, run once through the started system.
// Every entry of the key that is built from the pack (the volume entries are made at test time and are checked in
// role-lens-lists.test.ts and role-lens-linked-records.test.ts) is read on every surface it names (LS-01 to LS-07; LS-08 has no door,
// see role-lens-timeline.test.ts). For each user, surface and role choice:
//   1. the reply lists exactly the key's records (the key is the oracle; the test applies no rule of its own);
//   2. nothing the key says must not appear is in the reply: not as a record id and not anywhere in the reply's text (the canary);
//   3. what the lens lists is part of what "All contexts" lists for the same user and surface (the lens only takes records out).
// The test counts the surfaces it ran against the key and fails on 0.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { roleLensKey } from "../helpers/role-lens-key";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors, type TimelineEntryReply } from "../support/interaction-doors";
import { hubIdOfItem, lensOfChoice, organisationOfPersonItem, type KeyChoice } from "../support/role-lens-ids";
import { linkedIdsOf, listLinkedRecords, userOfProfile, type LinkedRecordsReply } from "../support/role-lens-doors";
import { sweepProfilePath } from "../support/register-doors";
import type { SurfaceResult } from "../../data/synthetic/role-lens-answer-key";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const queryOf = (lens: KeyChoice) => Object.entries(lens).map(([name, id]) => `&${name}=${id}`).join("");

interface Read { ids: string[]; text: string }

/** Every page of a surface's door with the given lens: its record ids and the text of every reply. */
async function readSurface(user: string, surface: SurfaceResult, lens: KeyChoice): Promise<Read> {
  const token = await system.tokenFor(user);
  const out: Read = { ids: [], text: "" };
  const subject = surface.subject;
  if (surface.surface === "LS-01" || surface.surface === "LS-03") {
    const kind = surface.surface === "LS-01" ? "people" : "organisations";
    const id = surface.surface === "LS-01" ? hubIdOfItem(subject!) : organisationOfPersonItem(subject!);
    const reply = await listLinkedRecords(system, user, kind, id, lens);
    if (reply.status !== 200) throw new Error(`listLinkedRecords answered ${reply.status}: ${reply.text}`);
    out.ids = linkedIdsOf(reply.body as unknown as LinkedRecordsReply);
    out.text = reply.text;
    return out;
  }
  let cursor: string | undefined;
  let pages = 0;
  do {
    pages += 1;
    if (surface.surface === "LS-02" || surface.surface === "LS-04") {
      const recordType = surface.surface === "LS-02" ? "person" : "organisation";
      const recordId = surface.surface === "LS-02" ? hubIdOfItem(subject!) : organisationOfPersonItem(subject!);
      const reply = await interactionDoors.getTimeline(system, token, { recordType, recordId, pageSize: 100, lens, ...(cursor === undefined ? {} : { cursor }) });
      if (reply.status !== 200) throw new Error(`getTimeline answered ${reply.status}: ${reply.text}`);
      out.ids.push(...(reply.body.entries as TimelineEntryReply[]).filter((entry) => entry.kind === "interaction").map((entry) => entry.id));
      out.text += reply.text;
      cursor = reply.body.nextCursor as string | undefined;
    } else {
      const path = surface.surface === "LS-05"
        ? `/api/v1/interactions/removed?removal=${surface.removal}&pageSize=100${queryOf(lens)}`
        : `/api/v1/records/${surface.surface === "LS-06" ? "issue" : "commitment"}?fields=title&pageSize=100${queryOf(lens)}`;
      const reply = await callBackend(system, token, "GET", `${path}${cursor === undefined ? "" : `&cursor=${cursor}`}`, {});
      if (reply.status !== 200) throw new Error(`${surface.surface} answered ${reply.status}: ${reply.text}`);
      const rows = (surface.surface === "LS-05" ? reply.body.items : reply.body.records) as Array<{ id: string }>;
      out.ids.push(...rows.map((row) => row.id));
      out.text += reply.text;
      cursor = reply.body.nextCursor as string | undefined;
    }
  } while (cursor !== undefined && pages < 200);
  return out;
}

describe("TS-08 every answer-key surface lists what the key says and nothing it forbids (FR-009, SC-001, SC-002)", () => {
  it("fr_009 each user, surface and role choice: exactly the key's records, no canary, and a subset of All contexts", async () => {
    const entries = roleLensKey().entries.filter((entry) => entry.inMemory !== true && entry.step !== "after" && (entry.surfaces ?? []).length > 0);
    let ran = 0;
    const allContexts = new Map<string, Promise<Read>>();
    for (const entry of entries) {
      const user = userOfProfile(entry.user);
      for (const surface of entry.surfaces!.filter((one) => one.surface !== "LS-08")) {
        const label = `${entry.caseKey} ${entry.user} ${surface.surface} ${surface.subject ?? ""} ${JSON.stringify(surface.choice)}`;
        // listLinkedRecords is asked only with a role (400 without one): All contexts on a person or organisation page is F-014's own read.
        const isLinked = surface.surface === "LS-01" || surface.surface === "LS-03";
        if (isLinked && Object.keys(surface.choice).length === 0) continue;
        const shown = await readSurface(user, surface, lensOfChoice(surface.choice));
        expect([...new Set(shown.ids)].sort(), label).toEqual([...surface.listed.map(hubIdOfItem)].sort());
        for (const hidden of surface.mustNotAppear) {
          expect(shown.ids, `${label} must not list ${hidden}`).not.toContain(hubIdOfItem(hidden));
          expect(shown.text, `${label} must not carry ${hidden} anywhere`).not.toContain(hubIdOfItem(hidden));
        }
        // Part of All contexts: the same user and surface read with no lens (read once for each; the linked lists have none to read).
        ran += 1;
        if (isLinked) continue;
        const base = `${user}|${surface.surface}|${surface.subject}|${surface.removal}`;
        if (!allContexts.has(base)) allContexts.set(base, readSurface(user, surface, {}));
        const everything = new Set((await allContexts.get(base)!).ids);
        for (const id of shown.ids) expect(everything.has(id), `${label}: ${id} is listed with a lens but not under All contexts`).toBe(true);
      }
    }
    expect(entries.length, "entries run").toBeGreaterThan(0);
    expect(ran, "surfaces run").toBeGreaterThan(0);
  }, 900_000);
});
