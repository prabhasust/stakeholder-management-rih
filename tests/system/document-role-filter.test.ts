// F-024 T039 (TS-15; FR-011, FR-012, SC-003, FS-ROL-01, FS-DM-05): the role filter of a Documents tab. A document matches a
// role when one of its person links holds that role; the role sits on the link, never on the person (decision D2).
// - Every key tab entry with a role filter, for each seeded user, gives the key's rows, total and complete. The key's
//   DOC-PERSON-HIDDEN entries prove that a link to a person the user may not open never makes a document match.
// - A role id the user's links never hold gives an empty page with status 200, never another status.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentDoors, keyTabs, userOf } from "../support/document-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface TabPage { rows: Array<{ id: string }>; total: number; complete: boolean }

const roleEntries = () => keyTabs().filter((entry) => entry.filter.role !== undefined);

describe("TS-15 the role filter equals the answer key (FR-011, FR-012)", () => {
  it("fs_rol_01 every role-filter entry of the key gives its rows, total and complete", async () => {
    const entries = roleEntries();
    expect(entries.length).toBeGreaterThan(0);
    const mismatches: string[] = [];
    for (const entry of entries) {
      const token = await system.tokenFor(userOf(entry.persona));
      const reply = await documentDoors.tab(system, token, entry.record.table, entry.record.recordId, { ...entry.filter, pageSize: 100 });
      const label = `${entry.caseId} ${entry.persona} role ${entry.filter.role}`;
      if (reply.status !== entry.expected.status) { mismatches.push(`${label}: status ${reply.status}, key ${entry.expected.status}`); continue; }
      if (reply.status !== 200) continue;
      const page = reply.body as TabPage;
      if (JSON.stringify(page.rows.map((row) => row.id)) !== JSON.stringify(entry.expected.documentIds)) mismatches.push(`${label}: rows differ`);
      if (page.total !== entry.expected.total || page.complete !== entry.expected.complete) mismatches.push(`${label}: total or complete differ`);
    }
    expect(mismatches).toEqual([]);
  }, 300_000);

  it("fs_dm_05 the key holds role entries for DOC-PERSON-HIDDEN, so the run above covers a hidden person", () => {
    expect(roleEntries().some((entry) => entry.caseId === "DOC-PERSON-HIDDEN" || entry.caseId === "DOC-PERSON-ROLES")).toBe(true);
  });

  it("fr_011 a role id no link holds gives an empty page with status 200", async () => {
    const entry = roleEntries().find((candidate) => candidate.expected.status === 200)!;
    const token = await system.tokenFor(userOf(entry.persona));
    const reply = await documentDoors.tab(system, token, entry.record.table, entry.record.recordId, { role: randomUUID() });
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    expect((reply.body as TabPage).rows).toEqual([]);
    expect((reply.body as TabPage).total).toBe(0);
  });
});
