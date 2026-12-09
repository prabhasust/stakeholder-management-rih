// "Already recorded" (TS-30; FR-020, FR-027, SC-007, SYN-MSY-05): two people get their own item for one meeting or email, and where
// the second may open the first's interaction there is only one interaction. A user who may not open it learns nothing.
// Colleagues are matched only after the hub's internal people are in the register, so a test that needs that runs the
// sync itself.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { entitySetOf } from "../../connectors/record-store/mapping";
import { registerHubBackend } from "../../mocks/scenario-engine/user-actions";
import { playScenarioById } from "../../mocks/scenario-engine/run-controller";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { TODAY } from "../helpers/simulation-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, confirmBodyOf, keptValuesOf, storedItem } from "../support/capture-calls";
import { itemsFor, meetingOf, rateRows } from "../support/capture-matching";
import { caseOf, itemsNamed, messagesOf } from "../support/capture-pack-seeds";
import { storedInteraction, storedLinksOf } from "../support/interaction-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const interactionCount = () => system.records.readRows(entitySetOf("interaction")).length;
const referenceFor = (caseId: string, userId: string) => messagesOf(caseId).find((entry) => entry.owner === userId)!.message.id;

/** One user's saved copy of a case's email, opened. */
async function openedCopy(caseId: string, userId: string, reference = referenceFor(caseId, userId)) {
  const user = await captureUserOn(system, userId);
  const saved = await user.save(reference);
  const itemId = saved.body.itemId as string;
  return { user, userId, itemId, review: await user.open(itemId) };
}

/** CAP-C08: both engagers' items, with the internal people synced, so each review matches both of them. */
async function twoSavedTheSameEmail() {
  await system.runInternalPeopleSync();
  const [firstUser, secondUser] = caseOf("CAP-C08").users.map((entry) => entry.userId);
  return { first: await openedCopy("CAP-C08", firstUser), second: await openedCopy("CAP-C08", secondUser) };
}

/** The first's confirm body without the link to one person. */
function without(review: DoorReply, userId: string) {
  const person = (review.body.people as Array<{ address: string; personId?: string }>)
    .find((entry) => entry.address.toLowerCase().startsWith(addressStartOf(userId)))!;
  const body = confirmBodyOf(review);
  return { ...body, people: body.people.filter((link) => link.person !== person.personId) };
}

const addressStartOf = (userId: string) => {
  const found = messagesOf("CAP-C08").find((entry) => entry.owner === userId)!.message;
  const at = caseOf("CAP-C08").users.findIndex((entry) => entry.userId === userId);
  return found.toRecipients[at].emailAddress.address.toLowerCase();
};

/** A seeded second item of a meeting two engagers attended, whose first attendee already confirmed. */
function secondItemOf(caseId: string) {
  const row = itemsNamed(caseId).find((item) => item.srih_status === "new")!;
  return { itemId: String(row.srih_captureitemid), userId: String(row._srih_user_value), seeded: row };
}

describe("TS-30 the first linked everyone: the second's item closes", () => {
  it("fr_020 CAP-C16 closes, points to the interaction and names its owner", async () => {
    const { itemId, userId } = secondItemOf("CAP-C16");
    const reply = await (await captureUserOn(system, userId)).open(itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toMatchObject({ status: "confirmed", canConfirm: false, alreadyRecorded: { kind: "closed" } });
    expect(reply.body.alreadyRecorded.owner.displayName).toEqual(expect.any(String));
    expect(storedItem(system, itemId)).toMatchObject({
      srih_status: "confirmed", _srih_interaction_value: reply.body.alreadyRecorded.interactionId,
    });
  });

  it("fr_020 the closed item keeps none of its values, and its rate record counts as confirmed", async () => {
    const { itemId, userId } = secondItemOf("CAP-C16");
    const reply = await (await captureUserOn(system, userId)).open(itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(keptValuesOf(storedItem(system, itemId))).toEqual([]);
    const rate = rateRows(system, userId).find((row) => row.srih_captureitem === itemId || row._srih_captureitem_value === itemId);
    expect(rate?.srih_confirmed).toBe(true);
  });

  it("fr_027 the capture rate counts one more confirmed meeting (green at T068)", async () => {
    const { itemId, userId } = secondItemOf("CAP-C16");
    const user = await captureUserOn(system, userId);
    const before = (await user.get("/rate")).body?.confirmed;
    await user.open(itemId);
    expect((await user.get("/rate")).body?.confirmed).toBe(before + 1);
  });

  it("fr_043 the close is audited and sent as a record change, and the interaction is not touched", async () => {
    const { itemId, userId } = secondItemOf("CAP-C16");
    const interactions = JSON.stringify(system.records.readRows(entitySetOf("interaction")));
    const links = JSON.stringify(system.records.readRows(entitySetOf("link")));
    await (await captureUserOn(system, userId)).open(itemId);
    expect(JSON.stringify(system.records.readRows(entitySetOf("interaction")))).toBe(interactions);
    expect(JSON.stringify(system.records.readRows(entitySetOf("link")))).toBe(links);
    const changes = (await system.hubSecurityEvents()).filter((event) => event.record?.id === itemId && event.detail?.startsWith("step=closed"));
    expect(changes).toHaveLength(1);
  });

  it("fr_020 opening it again gives the same answer", async () => {
    const { itemId, userId } = secondItemOf("CAP-C16");
    const user = await captureUserOn(system, userId);
    const first = await user.open(itemId);
    const again = await user.open(itemId);
    expect([again.status, again.body.status], again.text).toEqual([200, "confirmed"]);
    expect(again.body.alreadyRecorded).toEqual(first.body.alreadyRecorded);
  });

  // The key says only the government officer is matched on both copies of this meeting. That must stay true once the
  // register knows the hub's own staff, or the seeded interaction would no longer "link everyone".
  it("fr_020 CAP-C16 still closes after the internal-people sync", async () => {
    await system.runInternalPeopleSync();
    const { itemId, userId } = secondItemOf("CAP-C16");
    const reply = await (await captureUserOn(system, userId)).open(itemId);
    expect(reply.body.alreadyRecorded, reply.text).toMatchObject({ kind: "closed" });
  });

  it("fr_020 CAP-C08 an email: both saved it, the first linked everyone", async () => {
    const { first, second } = await twoSavedTheSameEmail();
    const confirmed = await first.user.confirm(first.review);
    expect(confirmed.status, confirmed.text).toBe(201);
    const reply = await second.user.open(second.itemId);
    expect(reply.body.alreadyRecorded, reply.text).toMatchObject({ kind: "closed", interactionId: confirmed.body.interactionId });
  });
});

describe("TS-30 the first left someone out: ask the owner", () => {
  it("fr_020 CAP-C17 stays waiting, names the owner and offers no confirm", async () => {
    const { itemId, userId } = secondItemOf("CAP-C17");
    const reply = await (await captureUserOn(system, userId)).open(itemId);
    expect(reply.body, reply.text).toMatchObject({ status: "new", canConfirm: false, alreadyRecorded: { kind: "needs_owner" } });
    expect(reply.body.alreadyRecorded.owner.displayName).toEqual(expect.any(String));
    expect(reply.body.marks).toContain("already_recorded_needs_owner");
    expect(storedItem(system, itemId).srih_status).toBe("new");
  });

  it("fr_020 confirming it is refused and saves nothing; it can still be dismissed", async () => {
    const { itemId, userId } = secondItemOf("CAP-C17");
    const user = await captureUserOn(system, userId);
    const review = await user.open(itemId);
    const before = interactionCount();
    const refused = await user.confirmWith(itemId, review.body.version, confirmBodyOf(review));
    expect([refused.status, refused.body.field], refused.text).toEqual([409, "already_recorded"]);
    expect(interactionCount()).toBe(before);
    expect(storedItem(system, itemId).srih_status).toBe("new");
    expect((await user.dismiss(itemId, review.body.version)).status).toBe(200);
  });

  it("fr_020 the second engager left out of the first's links needs the owner", async () => {
    const { first, second } = await twoSavedTheSameEmail();
    const reply = await first.user.confirmWith(first.itemId, first.review.body.version, without(first.review, second.userId));
    expect(reply.status, reply.text).toBe(201);
    const opened = await second.user.open(second.itemId);
    expect(opened.body.alreadyRecorded, opened.text).toMatchObject({ kind: "needs_owner", interactionId: reply.body.interactionId });
  });
});

describe("TS-30 the second may not open the first's interaction: nothing is revealed", () => {
  it("fr_020 CAP-C09 is an ordinary item, and confirming makes their own interaction", async () => {
    await system.runInternalPeopleSync();
    const [firstUser, secondUser] = caseOf("CAP-C09").users.map((entry) => entry.userId);
    const first = await openedCopy("CAP-C09", firstUser);
    const confirmed = await first.user.confirm(first.review);
    expect(confirmed.status, confirmed.text).toBe(201);

    const second = await openedCopy("CAP-C09", secondUser);
    expect(second.review.body).toMatchObject({ status: "new", canConfirm: true });
    expect(second.review.body.alreadyRecorded).toBeUndefined();
    expect(second.review.text).not.toContain(confirmed.body.interactionId);
    const own = await second.user.confirm(second.review);
    expect(own.status, own.text).toBe(201);
    expect(own.body.interactionId).not.toBe(confirmed.body.interactionId);
  });
});

describe("TS-30 the check runs again at confirm", () => {
  it("fr_020 opened before and confirmed after: refused, nothing saved", async () => {
    const { first, second } = await twoSavedTheSameEmail();
    expect(second.review.body.alreadyRecorded).toBeUndefined();
    await first.user.confirm(first.review);
    const before = [interactionCount(), system.records.readRows(entitySetOf("link")).length];
    const reply = await second.user.confirm(second.review);
    expect([reply.status, reply.body.field], reply.text).toEqual([409, "already_recorded"]);
    expect([interactionCount(), system.records.readRows(entitySetOf("link")).length]).toEqual(before);
    expect(storedItem(system, second.itemId).srih_status).toBe("new");
  });

  it("fr_020 two confirms at once give one interaction", async () => {
    const { first, second } = await twoSavedTheSameEmail();
    const before = interactionCount();
    const replies = await Promise.all([first.user.confirm(first.review), second.user.confirm(second.review)]);
    expect(replies.map((reply) => reply.status).sort(), replies.map((reply) => reply.text).join(" ")).toEqual([201, 409]);
    expect(interactionCount()).toBe(before + 1);
  });

  it("fr_021 one email saved by two stores its attachment once (green at T055)", async () => {
    const [{ owner, message }] = messagesOf("CAP-C01");
    const [, secondUser] = caseOf("CAP-C08").users.map((entry) => entry.userId);
    const otherUser = secondUser === owner ? caseOf("CAP-C08").users[0].userId : secondUser;
    system.copyMailMessage(owner, otherUser, message.id);
    await system.runInternalPeopleSync();
    const first = await openedCopy("CAP-C01", owner);
    const second = await openedCopy("CAP-C01", otherUser, message.id);
    const documents = system.records.readRows(entitySetOf("document")).length;
    const confirmed = await first.user.confirm(first.review, ["letter-depot-connection-staging.txt"]);
    expect(confirmed.status, confirmed.text).toBe(201);
    const refused = await second.user.confirm(second.review, ["letter-depot-connection-staging.txt"]);
    expect([refused.status, refused.body.field], refused.text).toEqual([409, "already_recorded"]);
    expect(system.records.readRows(entitySetOf("document")).length).toBe(documents + 1);
  });
});

describe("IT-09 two attendees of one meeting", () => {
  const PACK_USER: Record<string, string> = {};
  beforeAll(() => {
    const [first, second] = caseOf("CAP-C16").users.map((entry) => entry.userId);
    PACK_USER["sim.engager01@evo-sim.example"] = first;
    PACK_USER["sim.engager02@evo-sim.example"] = second;
    registerHubBackend({
      tokenFor: (address) => system.tokenFor(PACK_USER[address]),
      send: async (token, call, requestId) =>
        (await callBackend(system, token, call.method, call.path, { body: call.body, headers: call.headers, requestId })).status,
      sourceOf: () => undefined,
    });
  });
  afterAll(() => registerHubBackend(undefined));

  it("it_09 each has their own item, the interaction is one, and the second's item closes", async () => {
    const { run } = await playScenarioById(system.simulation.environment, "capture/it-09-two-attendees", { timingMode: "step", today: TODAY });
    while (run.status().state === "waiting-for-trigger") await run.trigger();
    await run.whenFinished();

    // The first attendee confirmed it in the pack; the ticks add no second item for either.
    const [first, second] = Object.values(PACK_USER);
    expect(itemsFor(system, first, meetingOf("CAP-C16", first))).toHaveLength(1);
    expect(itemsFor(system, second, meetingOf("CAP-C16", second))).toHaveLength(1);
    const interactionId = String(itemsFor(system, first, meetingOf("CAP-C16", first))[0]._srih_interaction_value);
    const before = interactionCount();
    const reply = await (await captureUserOn(system, second)).open(secondItemOf("CAP-C16").itemId);
    expect(reply.body.alreadyRecorded, reply.text).toMatchObject({ kind: "closed", interactionId });
    expect(interactionCount()).toBe(before);
    expect(storedInteraction(system, interactionId)).toMatchObject({ status: "confirmed" });
    expect(storedLinksOf(system, interactionId)).toHaveLength(2);
  });
});
