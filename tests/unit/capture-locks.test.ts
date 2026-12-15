// Capture's in-memory locks (data-model §9.1; FR-003, FR-012, FR-024): two overlapping calls for one key run one after
// the other, calls for different keys do not wait for each other, and a failed call releases the lock.
import { describe, expect, it } from "vitest";
import { withAttachmentLock, withRunLock, withSourceLock } from "../../services/bff/src/capture/capture-locks";

/** A piece of work that notes when it starts and ends, and ends only when the test lets it. */
function heldWork(name: string, notes: string[]) {
  let release = (): void => undefined;
  const held = new Promise<void>((resolve) => { release = resolve; });
  const work = async () => {
    notes.push(`${name} starts`);
    await held;
    notes.push(`${name} ends`);
    return name;
  };
  return { work, release: () => release() };
}

/** Lets every waiting promise step that can run, run. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

type Lock = (work: () => Promise<string>, user: string) => Promise<string>;

const LOCKS: ReadonlyArray<[string, Lock]> = [
  ["source", (work, user) => withSourceLock(user, "identity-1", work)],
  ["run", (work, user) => withRunLock(user, work)],
  ["attachment", (work, user) => withAttachmentLock(user, work)],
];

describe.each(LOCKS)("the %s lock", (_name, lock) => {
  it("fr_003 serialises two overlapping calls for one key", async () => {
    const notes: string[] = [];
    const first = heldWork("first", notes);
    const second = heldWork("second", notes);
    const results = Promise.all([lock(first.work, "user-1"), lock(second.work, "user-1")]);
    await settle();
    expect(notes).toEqual(["first starts"]);
    second.release();
    first.release();
    expect(await results).toEqual(["first", "second"]);
    expect(notes).toEqual(["first starts", "first ends", "second starts", "second ends"]);
  });

  it("fr_012 lets calls for different keys run together", async () => {
    const notes: string[] = [];
    const first = heldWork("first", notes);
    const other = heldWork("other", notes);
    const results = Promise.all([lock(first.work, "user-1"), lock(other.work, "user-2")]);
    await settle();
    expect(notes).toEqual(["first starts", "other starts"]);
    first.release();
    other.release();
    await results;
  });

  it("fr_024 releases the lock when the work fails", async () => {
    await expect(lock(async () => { throw new Error("planted failure"); }, "user-1")).rejects.toThrow("planted failure");
    await expect(lock(async () => "next", "user-1")).resolves.toBe("next");
  });
});

describe("the locks are apart from each other", () => {
  it("fr_024 a user's run lock does not hold back their attachment lock", async () => {
    const notes: string[] = [];
    const run = heldWork("run", notes);
    const attachment = heldWork("attachment", notes);
    const results = Promise.all([withRunLock("user-1", run.work), withAttachmentLock("user-1", attachment.work)]);
    await settle();
    expect(notes).toEqual(["run starts", "attachment starts"]);
    run.release();
    attachment.release();
    await results;
  });
});
