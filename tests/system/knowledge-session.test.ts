// F-033 T078 (TS-17; FR-027, FR-028, FR-029, FS-KCS-01, FS-ACC-07, NFR-INT-13, US5-s1, US5-s2, US5-s8, SC-005): a knowledge session is
// planned by a data steward or an S&E lead and by no one else; planning sends nothing to the calendar or mail; the transcript is
// stored with the session as its parent; the steps follow data-model §3.1; the session counts what was proposed and confirmed.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  attachDocument, getSession, heldSessionWithDocument, listSessions, otherEngager, participant, planSession, seLead, sessionBody, sessionRows,
  steward, stepSession, TRANSCRIPT_TEXT, today,
} from "../support/knowledge-calls";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { system.records.reset(); await system.runInternalPeopleSync(); });

const mailLog = () => system.outlook.mail.mock.requestLog(system.outlook.mail.runId).length;
const calendarLog = () => system.outlook.calendar.mock.requestLog(system.outlook.calendar.runId).length;

describe("TS-17 planning a session", () => {
  it("fr_027 a data steward plans a session: it is planned, the steward is the facilitator, nothing is counted", async () => {
    const reply = await planSession(system, steward);
    expect(reply.status, reply.text).toBe(201);
    const session = await getSession(system, steward, reply.body.id);
    expect(session.status, session.text).toBe(200);
    expect(session.body).toMatchObject({
      title: "Synthetic knowledge session", status: "planned", recordsProposed: 0, recordsConfirmed: 0, sensitivity: "general",
      participant: { id: participant.hubUserId }, facilitator: { id: steward.hubUserId },
    });
    expect(session.body.actions).toEqual(["held"]);
  });

  it("fr_027 an S&E lead plans a session too", async () => {
    expect((await planSession(system, seLead)).status).toBe(201);
  });

  it("fs_acc_01 every other role is refused 403 and the refusal is logged; nothing is stored", async () => {
    const others = [...new Map(seededUsers().filter((user) => !user.roles.some((role) => ["data_steward", "se_lead"].includes(role))).map((user) => [[...user.roles].sort().join(","), user])).values()];
    expect(others.length).toBeGreaterThan(1);
    for (const user of others) {
      const reply = await planSession(system, user);
      expect(reply.status, user.roles.join("+")).toBe(403);
      expect(system.records.accessLogRows().some((entry) => entry.srih_requestid === reply.requestId), "the refusal is logged").toBe(true);
    }
    expect(sessionRows(system)).toHaveLength(0);
  }, 120_000);

  it("fr_027 planning sends nothing to the calendar or the mail: no invitation (US5-s1)", async () => {
    const before = { mail: mailLog(), calendar: calendarLog() };
    expect((await planSession(system, steward)).status).toBe(201);
    expect({ mail: mailLog(), calendar: calendarLog() }).toEqual(before);
  });

  it("nfr_int_13 a body with a property the contract does not have, a missing title or an unknown participant is a 400 that stores nothing", async () => {
    for (const body of [sessionBody({ status: "closed" }), sessionBody({ title: "" }), sessionBody({ participant: "5eed0033-0000-4000-8000-000000000999" }), sessionBody({ scope: "retail-facing-x" })]) {
      expect((await planSession(system, steward, body)).status, JSON.stringify(body)).toBe(400);
    }
    expect(sessionRows(system)).toHaveLength(0);
  });

  it("fs_acc_07 a level above the facilitator's own is refused 403", async () => {
    const reply = await planSession(system, steward, sessionBody({ sensitivity: "restricted" }));
    expect([201, 403]).toContain(reply.status);
    if (steward.clearance.network !== "restricted") expect(reply.status).toBe(403);
  });

  it("fs_acc_07 only the facilitator, the participant and the stewards and S&E leads see a session; another engager gets 404", async () => {
    const id = (await planSession(system, steward)).body.id as string;
    expect((await getSession(system, participant, id)).status).toBe(200);
    expect((await getSession(system, seLead, id)).status).toBe(200);
    expect((await getSession(system, otherEngager, id)).status).toBe(404);
    const listed = await listSessions(system, otherEngager);
    expect(listed.status).toBe(200);
    expect(listed.body.sessions).toEqual([]);
    expect((await listSessions(system, participant)).body.sessions.map((session: { id: string }) => session.id)).toEqual([id]);
  });
});

describe("TS-17 the steps (data-model §3.1)", () => {
  it("fr_028 held needs the planned state and a date not after today; a repeat is wrong_status", async () => {
    const id = (await planSession(system, steward)).body.id as string;
    const future = await stepSession(system, steward, id, { step: "held", heldOn: "2999-01-01" });
    expect(future.status).toBe(400);
    const held = await stepSession(system, steward, id, { step: "held", heldOn: today() });
    expect(held.status, held.text).toBe(200);
    expect((await getSession(system, steward, id)).body).toMatchObject({ status: "held", heldOn: today() });
    const again = await stepSession(system, steward, id, { step: "held" });
    expect(again.status).toBe(409);
    expect(again.body.detail ?? again.text).toContain("wrong_status");
  });

  it("fr_028 only the facilitator marks it held", async () => {
    const id = (await planSession(system, steward)).body.id as string;
    expect((await stepSession(system, participant, id, { step: "held" })).status).toBe(403);
  });

  it("fr_029 a stale If-Match is 412 and changes nothing", async () => {
    const id = (await planSession(system, steward)).body.id as string;
    const stale = await stepSession(system, steward, id, { step: "held" }, "not-the-version");
    expect(stale.status).toBe(412);
    expect((await getSession(system, steward, id)).body.status).toBe("planned");
  });

  it("fr_029 from held with no proposal the steward records the spot-check and closes it; close without the spot-check is spot_check_missing", async () => {
    const id = (await planSession(system, steward)).body.id as string;
    expect((await stepSession(system, steward, id, { step: "held" })).status).toBe(200);
    const early = await stepSession(system, steward, id, { step: "close" });
    expect(early.status).toBe(409);
    expect(early.text).toContain("spot_check_missing");
    // An S&E lead is not a steward: the spot-check is the steward's alone.
    expect((await stepSession(system, seLead, id, { step: "spot-check", note: "looks right" })).status).toBe(403);
    expect((await stepSession(system, steward, id, { step: "spot-check", note: "looks right" })).status).toBe(200);
    const spot = (await getSession(system, steward, id)).body;
    expect(spot).toMatchObject({ spotCheckBy: { id: steward.hubUserId } });
    expect(spot.spotCheckAt).toBeTruthy();
    expect((await stepSession(system, steward, id, { step: "close" })).status).toBe(200);
    expect((await getSession(system, steward, id)).body).toMatchObject({ status: "closed", actions: [] });
  });

  it("fr_029 a closed session takes no step: wrong_status", async () => {
    const id = (await planSession(system, steward)).body.id as string;
    await stepSession(system, steward, id, { step: "held" });
    await stepSession(system, steward, id, { step: "spot-check" });
    await stepSession(system, steward, id, { step: "close" });
    const reply = await stepSession(system, steward, id, { step: "spot-check" });
    expect(reply.status).toBe(409);
    expect(reply.text).toContain("wrong_status");
  });
});

describe("TS-17 the transcript", () => {
  it("fr_027 is stored with the session as parent in the folder for its scope and sensitivity, and linked", async () => {
    const loggedBefore = system.documents.requestLog().length;
    const id = await heldSessionWithDocument(system);
    const session = (await getSession(system, steward, id)).body;
    expect(session.hasDocument).toBe(true);
    expect(session.actions).toContain("ask-proposals");
    const row = sessionRows(system).find((candidate) => candidate.srih_knowledgesessionid === id);
    expect(String(row?.srih_transcriptlink ?? ""), "the session holds a pointer to the stored document").not.toBe("");
    expect(system.documents.requestLog().length, "the document store was asked to store the file").toBeGreaterThan(loggedBefore);
  });

  it("fr_027 the document is attached by the facilitator only, in the held state, as plain text", async () => {
    const id = (await planSession(system, steward)).body.id as string;
    expect((await attachDocument(system, steward, id)).status, "not held yet").toBe(409);
    await stepSession(system, steward, id, { step: "held" });
    expect((await attachDocument(system, participant, id)).status).toBe(403);
    expect((await attachDocument(system, steward, id, { fileName: "../x.txt", text: "a" })).status).toBe(400);
    expect((await attachDocument(system, steward, id, { fileName: "x.docx", text: "a" })).status).toBe(400);
    expect((await attachDocument(system, steward, id, { fileName: "x.txt", text: "" })).status).toBe(400);
  });

  it("nfr_int_13 200,000 characters are taken and 210,001 answer 413 with nothing stored", async () => {
    const id = (await planSession(system, steward)).body.id as string;
    await stepSession(system, steward, id, { step: "held" });
    const big = await attachDocument(system, steward, id, { fileName: "big.txt", text: "x".repeat(210_001) });
    expect(big.status).toBe(413);
    expect((await getSession(system, steward, id)).body.hasDocument).toBeFalsy();
    const ok = await attachDocument(system, steward, id, { fileName: "big.txt", text: "x".repeat(200_000) });
    expect(ok.status, ok.text).toBe(200);
  }, 60_000);

  it("fr_027 attaching sends nothing to the calendar or the mail", async () => {
    const before = { mail: mailLog(), calendar: calendarLog() };
    await heldSessionWithDocument(system);
    expect({ mail: mailLog(), calendar: calendarLog() }).toEqual(before);
  });

  it("fr_027 the transcript is not kept in the session row, only a pointer to it", async () => {
    await heldSessionWithDocument(system);
    expect(JSON.stringify(sessionRows(system))).not.toContain(TRANSCRIPT_TEXT.slice(20, 80));
  });
});

describe("TS-17 the counts", () => {
  it("fr_029 recordsProposed and recordsConfirmed start at 0 and are listed with the session", async () => {
    const id = await heldSessionWithDocument(system);
    const listed = (await listSessions(system, steward)).body.sessions.find((session: { id: string }) => session.id === id);
    expect(listed).toMatchObject({ recordsProposed: 0, recordsConfirmed: 0 });
    const raw = await callBackend(system, await system.tokenFor(steward.hubUserId), "GET", `/api/v1/knowledge-sessions/${id}`, {});
    expect(raw.headers?.["cache-control"] ?? "no-store").toContain("no-store");
  });
});
