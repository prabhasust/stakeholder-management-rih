// F-021 T039 (TS-11; FR-007, FR-008, FR-009, FS-COM-04, BRU-07, NFR-DAT-01): changing a commitment's status through the started
// system: the four statuses, the note a closing needs, who and when it was closed, the reopen, and the history row of each
// change. The fault clause for `changeCommitmentStatus` is in commitment-faults.test.ts (T039 adds its row there).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentContractErrors, commitmentDoors, laidCommitment } from "../support/commitment-doors";
import { pageOf, storedState, users, versionOfCommitment } from "../support/commitment-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

// An open commitment the S&E lead may change.
const target = () => laidCommitment("COM-DUE-P8");

async function setStatus(body: unknown, commitmentId = target().id, as = users().lead) {
  const token = await system.tokenFor(as);
  return commitmentDoors.change(system, token, "PUT", `/${commitmentId}/status`, body, { version: await versionOfCommitment(system, token, commitmentId) });
}

type View = { status: string; closureNote: string | null; closed: { by: { id: string }; on: string } | null; history: Array<{ field: string; toValue: string | null; closureNote: string | null }> };
const statusRows = (view: View) => view.history.filter((line) => line.field === "status");

describe("T039 status, closing and reopening (FR-007 to FR-009)", () => {
  it("fr_008 Done without a note and Cancelled without a reason are refused naming the note, and nothing is saved", async () => {
    for (const body of [{ status: "done" }, { status: "done", closureNote: "   " }, { status: "cancelled" }, { status: "cancelled", closureNote: "" }]) {
      const before = storedState(system);
      const reply = await setStatus(body);
      expect([reply.status, reply.body.field], `${JSON.stringify(body)}: ${reply.text}`).toEqual([400, "closureNote"]);
      expect(storedState(system)).toBe(before);
    }
  });

  it("fr_008 with a note the commitment is closed, who and when are set, and the history row holds the note", async () => {
    const before = await pageOf(system, await system.tokenFor(users().lead), target().id);
    const reply = await setStatus({ status: "done", closureNote: "The timetable went out on time." });
    expect(reply.status, reply.text).toBe(200);
    expect(commitmentContractErrors("CommitmentRecordView", reply.body)).toEqual([]);
    const view = reply.body as unknown as View;
    expect([view.status, view.closureNote, view.closed?.by.id]).toEqual(["done", "The timetable went out on time.", users().lead]);
    expect(Number.isNaN(Date.parse(view.closed!.on))).toBe(false);
    expect(statusRows(view)).toHaveLength(statusRows(before as unknown as View).length + 1);
    expect(statusRows(view)[0]).toMatchObject({ toValue: "done", closureNote: "The timetable went out on time." });
  });

  it("fr_008 Cancelled keeps its reason as the closure note", async () => {
    const reply = await setStatus({ status: "cancelled", closureNote: "The request was withdrawn." });
    expect(reply.status, reply.text).toBe(200);
    expect([reply.body.status, reply.body.closureNote]).toEqual(["cancelled", "The request was withdrawn."]);
  });

  it("fr_009 reopening empties the note and who and when, and the history keeps the earlier note", async () => {
    expect((await setStatus({ status: "done", closureNote: "Done at the first meeting." })).status).toBe(200);
    const reopened = await setStatus({ status: "open" });
    expect(reopened.status, reopened.text).toBe(200);
    const view = reopened.body as unknown as View;
    expect([view.status, view.closureNote, view.closed]).toEqual(["open", null, null]);
    expect(statusRows(view).some((line) => line.closureNote === "Done at the first meeting.")).toBe(true);
    expect(statusRows(view)[0]).toMatchObject({ toValue: "open", closureNote: null });
  });

  it("fr_007 the same status again gives 200 and writes no history row", async () => {
    const before = await pageOf(system, await system.tokenFor(users().lead), target().id);
    const reply = await setStatus({ status: before.status });
    expect(reply.status, reply.text).toBe(200);
    expect((reply.body.history as unknown[]).length).toBe(before.history.length);
  });

  it("fr_007 In progress and back to Open are allowed, and each is one history row", async () => {
    const started = await setStatus({ status: "in-progress" });
    expect([started.status, started.body.status], started.text).toEqual([200, "in-progress"]);
    const back = await setStatus({ status: "open" });
    expect([back.status, back.body.status]).toEqual([200, "open"]);
    expect(statusRows(back.body as unknown as View).slice(0, 2).map((line) => line.toValue)).toEqual(["open", "in-progress"]);
  });

  it("fs_com_04 overdue is not a status to choose, and a note on Open or In progress is refused", async () => {
    const before = storedState(system);
    const overdue = await setStatus({ status: "overdue" });
    expect([overdue.status, overdue.body.field]).toEqual([400, "status"]);
    const noted = await setStatus({ status: "open", closureNote: "Not a closing." });
    expect([noted.status, noted.body.field]).toEqual([400, "closureNote"]);
    expect(storedState(system)).toBe(before);
  });

  it("fs_acc_02 a role that may not update commitments is refused and nothing is saved", async () => {
    const before = storedState(system);
    const reply = await setStatus({ status: "in-progress" }, target().id, users().execFull);
    expect([403, 404], reply.text).toContain(reply.status);
    expect(storedState(system)).toBe(before);
  });
});
