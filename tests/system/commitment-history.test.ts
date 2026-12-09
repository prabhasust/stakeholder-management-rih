// F-021 T041 (TS-27; FR-029, FS-ACC-08, NFR-DAT-01): the record of what changed on a commitment, through the started system.
// - Every change writes one entry in the change log (F-006's access log: who, what, when).
// - A change of due date, owner or status also writes one history row, and the page lists it.
// - A closure note in the history is hidden whenever the description is hidden from the reader.
// - Opening a restricted commitment writes an access-log entry first; with the log down nothing is shown (503).
// - COM-SLIPPED shows both of its due dates.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend } from "../helpers/record-doors";
import { commitmentContractErrors, commitmentDoors, laidCommitment } from "../support/commitment-doors";
import { dateInDays, newCommitmentBody, pageOf, users, versionOfCommitment } from "../support/commitment-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

type Line = { field: string; fromValue: string | null; toValue: string | null; closureNote: string | null };
type View = { version: string; history: Line[]; maskedFields: string[]; closureNote: string | null; description: string | null };

// The change log entries of one request: the create or edit that names a record. (A create also has an entry before the
// record exists, which names none, and the page read after a change writes a "read" entry of its own.)
const entriesFor = (requestId: string) => system.records.accessLogRows().filter(
  (row) => Object.values(row).includes(requestId) && row.srih_action !== "read" && Number(row.srih_recordcount) > 0,
);
const lines = (view: { history: unknown }, field: string) => (view.history as Line[]).filter((line) => line.field === field);

async function change(path: string, method: "PUT" | "PATCH", body: unknown, requestId: string, commitmentId = laidCommitment("COM-DUE-P8").id, as = users().lead) {
  const token = await system.tokenFor(as);
  return commitmentDoors.change(system, token, method, `/${commitmentId}${path}`, body, { version: await versionOfCommitment(system, token, commitmentId), requestId });
}

describe("T041 history and change log (FR-029)", () => {
  it("fr_029 each kind of change writes one change-log entry, and a due-date, owner or status change writes one history row", async () => {
    const due = dateInDays(30);
    const cases: Array<{ path: string; method: "PUT" | "PATCH"; body: unknown; field: string; request: string }> = [
      { path: "", method: "PATCH", body: { dueDate: due }, field: "due-date", request: "1f0f0000-0000-4000-8000-000000000041" },
      { path: "/owner", method: "PUT", body: { owner: users().relOwner }, field: "owner", request: "1f0f0000-0000-4000-8000-000000000042" },
      { path: "/status", method: "PUT", body: { status: "in-progress" }, field: "status", request: "1f0f0000-0000-4000-8000-000000000043" },
    ];
    const id = laidCommitment("COM-DUE-P8").id;
    for (const one of cases) {
      const before = lines(await pageOf(system, await system.tokenFor(users().lead), id), one.field).length;
      const reply = await change(one.path, one.method, one.body, one.request);
      expect(reply.status, `${one.field}: ${reply.text}`).toBe(200);
      expect(entriesFor(one.request), `${one.field} change log`).toHaveLength(1);
      expect(lines(reply.body as unknown as View, one.field), `${one.field} history`).toHaveLength(before + 1);
    }
  });

  it("fr_029 a change that is refused writes no history row", async () => {
    const id = laidCommitment("COM-DUE-P8").id;
    const token = await system.tokenFor(users().lead);
    const before = (await pageOf(system, token, id)).history.length;
    expect((await change("/status", "PUT", { status: "done" }, "1f0f0000-0000-4000-8000-000000000044")).status).toBe(400);
    expect((await pageOf(system, token, id)).history).toHaveLength(before);
  });

  it("fr_029 a new commitment starts its history with its due date, owner and status, and one create entry", async () => {
    const requestId = "1f0f0000-0000-4000-8000-000000000045";
    const token = await system.tokenFor(users().lead);
    const created = await commitmentDoors.change(system, token, "POST", "", newCommitmentBody(), { requestId });
    expect(created.status, created.text).toBe(201);
    expect(entriesFor(requestId)).toHaveLength(1);
    expect((created.body as unknown as View).history.map((line) => line.field).sort()).toEqual(["due-date", "owner", "status"]);
  });

  it("fs_acc_08 a history closure note is hidden whenever the description is hidden, and the page says so", async () => {
    const id = laidCommitment("COM-DUE-P8").id;
    expect((await change("/status", "PUT", { status: "done", closureNote: "Sent on time." }, "1f0f0000-0000-4000-8000-000000000046")).status).toBe(200);
    const admin = await system.tokenFor(users().admin);
    const view = (await callBackend(system, admin, "GET", "/api/v1/access/settings")).body as { settings: Record<string, string[]>; versions: Record<string, string> };
    const set = await callBackend(system, admin, "PUT", "/api/v1/access/settings/access.hiddenFields", {
      body: { value: [...view.settings["access.hiddenFields"], "commitment.description"] },
      headers: { "if-match": view.versions["access.hiddenFields"], "idempotency-key": "1f0f0000-0000-4000-8000-000000000047" },
    });
    expect(set.status, set.text).toBe(200);
    const page = (await commitmentDoors.get(system, await system.tokenFor(users().execFull), id)).body as unknown as View;
    expect(page.description).toBeNull();
    expect(page.closureNote).toBeNull();
    expect(page.history.map((line) => line.closureNote)).toEqual(page.history.map(() => null));
    expect(page.maskedFields).toEqual(expect.arrayContaining(["description", "closureNote", "historyClosureNote"]));
  });

  it("fs_acc_08 opening COM-RESTRICTED writes one access-log entry, and with the log down the door gives 503 and shows nothing", async () => {
    const restricted = laidCommitment("COM-RESTRICTED");
    const token = await system.tokenFor(users().lead);
    const requestId = "1f0f0000-0000-4000-8000-000000000048";
    const reply = await commitmentDoors.get(system, token, restricted.id, requestId);
    expect(reply.status, reply.text).toBe(200);
    expect(commitmentContractErrors("CommitmentRecordView", reply.body)).toEqual([]);
    const reads = system.records.accessLogRows().filter((row) => Object.values(row).includes(requestId) && JSON.stringify(row).includes(restricted.id));
    // The page's read is one entry. With no external person to name, the page also asks the store whether a link is hidden
    // (CR-F021-13), and each such question is logged on its own (CR-F016-09 condition 2): a second `read` entry that names
    // the question and never the answer.
    expect(reads.map((row) => row.srih_action)).toEqual(["read", "read"]);
    const questions = reads.filter((row) => String(row.srih_detail).includes("action=hidden_links"));
    expect(questions).toHaveLength(1);
    expect(JSON.stringify(questions[0])).not.toMatch(/true|false/);
    system.records.setAccessLogWritable(false);
    try {
      const refused = await commitmentDoors.get(system, token, restricted.id);
      expect([refused.status, (refused.body as { type: string }).type]).toEqual([503, "urn:srih:problem:log_unavailable"]);
      expect(refused.text).not.toContain(restricted.title);
    } finally {
      system.records.setAccessLogWritable(true);
    }
  });

  it("fr_029 COM-SLIPPED shows both its due dates", async () => {
    const slipped = laidCommitment("COM-SLIPPED");
    const page = await pageOf(system, await system.tokenFor(users().lead), slipped.id);
    const [slip] = lines(page, "due-date");
    expect(slip.fromValue).not.toBeNull();
    expect(slip.toValue).not.toBeNull();
    expect(slip.fromValue).not.toBe(slip.toValue);
    expect(page.dueDate).toBe(slip.toValue);
  });
});
