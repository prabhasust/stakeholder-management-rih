// Capture's in-memory locks (data-model §9.1; FR-003, FR-012, FR-024). Calls with the same key run one after another,
// so two overlapping saves, matching runs or attachment retries cannot both act on "nothing there yet". The locks live
// in this one backend process and are gone when it stops.

/** For each key held now, the work that the next caller of that key waits for. */
const lastInLine = new Map<string, Promise<unknown>>();

async function withLock<T>(key: string, work: () => Promise<T>): Promise<T> {
  const before = lastInLine.get(key) ?? Promise.resolve();
  // The caller before may have failed. That is theirs to handle; this work still takes its turn.
  const mine = before.catch(() => undefined).then(work);
  lastInLine.set(key, mine);
  try {
    return await mine;
  } finally {
    if (lastInLine.get(key) === mine) lastInLine.delete(key);
  }
}

/** One user and one email or meeting: held while a save or a matching run decides whether to create its item. */
export function withSourceLock<T>(user: string, identity: string, work: () => Promise<T>): Promise<T> {
  return withLock(JSON.stringify(["source", user, identity]), work);
}

/**
 * One email or meeting, whoever holds it: the "Already recorded" check and the write that follows it, so two colleagues
 * acting at once give one interaction (FR-020).
 */
export function withIdentityLock<T>(identity: string, work: () => Promise<T>): Promise<T> {
  return withLock(JSON.stringify(["identity", identity]), work);
}

const runKey =(user: string): string => JSON.stringify(["run", user]);

/** One user's calendar matching run. */
export function withRunLock<T>(user: string, work: () => Promise<T>): Promise<T> {
  return withLock(runKey(user), work);
}

/** Whether a run of this user is going now. A second one is answered `running` rather than made to wait. */
export function isRunHeld(user: string): boolean {
  return lastInLine.has(runKey(user));
}

const proposalKey = (itemId: string): string => JSON.stringify(["proposal", itemId]);

/**
 * F-020 (FR-002, NFR-SEC-A11): one proposal request for one item at a time. The caller who finds the item's proposal
 * being asked for now is not made to wait: it gets `"held"` at once and the door answers `preparing`. The check and the
 * taking of the lock happen in one step, so two calls at once can never both ask the assistant.
 */
export function withProposalLock<T>(itemId: string, work: () => Promise<T>): Promise<T | "held"> {
  if (lastInLine.has(proposalKey(itemId))) return Promise.resolve("held");
  return withLock(proposalKey(itemId), work);
}

const followUpKey = (user: string): string => JSON.stringify(["follow-up", user]);

/** F-020 (ADR-F020-04): one user's second phase of confirm, so a commitment is never made by two runs at once. */
export function withFollowUpLock<T>(user: string, work: () => Promise<T>): Promise<T> {
  return withLock(followUpKey(user), work);
}

/** Whether a second phase of this user is running now. A second request is then answered `running` rather than made to wait. */
export function isFollowUpHeld(user: string): boolean {
  return lastInLine.has(followUpKey(user));
}

const attachmentKey = (user: string): string => JSON.stringify(["attachment", user]);

/** One user's waiting attachments. */
export function withAttachmentLock<T>(user: string, work: () => Promise<T>): Promise<T> {
  return withLock(attachmentKey(user), work);
}

/** Whether this user's files are being tried now. A retry is then answered `running` rather than made to wait. */
export function isAttachmentHeld(user: string): boolean {
  return lastInLine.has(attachmentKey(user));
}
