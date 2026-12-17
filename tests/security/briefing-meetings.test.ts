// F-030 T026 (T-MEET-05; FR-002, FR-003, NFR-PRV-03, SC-009, FS-CAP-02): the calendar is the caller's own and is read narrowly.
// Written before T027. With the test switch on:
//   - a user cannot generate a pack from another user's event (404, the same as an event that does not exist);
//   - the calendar request asks for no event body and no attendee list beyond what the matching rule needs;
//   - an unauthenticated call to the meetings door is refused.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { briefingKey, briefingPlan } from "../support/briefing-pack";
import { callWithKey } from "../support/briefing-doors";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const calendarUsers = () => (briefingPlan() as unknown as { calendarUsers: Record<string, { userKey: string; hubUserId: string }> }).calendarUsers;
const ownerId = (userKey: string): string => Object.values(calendarUsers()).find((owner) => owner.userKey === userKey)!.hubUserId;
const plannedMeetings = () => (briefingPlan() as unknown as { meetings: Array<{ subjectKey: string; subject: string }> }).meetings;

describe("briefing meetings: the caller's own calendar only", () => {
  let system: StartedSystem;
  const logLines: string[] = [];
  beforeAll(async () => { system = await startSystem({ write: (line: string) => { logLines.push(line); }, calendarMatchingTestSwitch: true }); }, 300_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("sc_009 another user's event id is 404 not_found, exactly as an event that does not exist", async () => {
    const entry = briefingKey().entries.find((candidate) => candidate.subjectKey === "BRF-MEETING-01" && candidate.filterCase === "default")!;
    const subject = plannedMeetings().find((meeting) => meeting.subjectKey === "BRF-MEETING-01")!.subject;
    const event = system.outlook.calendar.mock.calendar(system.outlook.calendar.runId, ownerId("evo-007-network-engager")).find((candidate) => candidate.subject === subject)!;
    const otherToken = await system.tokenFor(ownerId("evo-006-network-engager"));
    const body = { subject: { kind: "meeting", id: event.id }, timeFrame: entry.timeFrame, roleIds: entry.roleIds };
    const theirs = await callWithKey(system, otherToken, "POST", "/api/v1/briefings", body);
    const missing = await callWithKey(system, otherToken, "POST", "/api/v1/briefings", { ...body, subject: { kind: "meeting", id: "test-event-not-real" } });
    expect(theirs.status).toBe(404);
    expect(missing.status).toBe(404);
    // Same problem type and title: nothing tells the caller the event exists for someone else.
    const shape = (text: string) => { const problem = JSON.parse(text) as { type: string; title: string; detail: string }; return [problem.type, problem.title, problem.detail]; };
    expect(shape(theirs.text)).toEqual(shape(missing.text));
  }, 120_000);

  // CR-F017-BRIEF: the meetings door uses F-017's body-free read. Both calendar calls (the list and the one event) must select no body.
  it("nfr_prv_03 every calendar request of the meetings door selects no body and no bodyPreview", async () => {
    const token = await system.tokenFor(ownerId("evo-007-network-engager"));
    const before = system.outlook.calendar.mock.selectsAsked(system.outlook.calendar.runId).length;
    const listed = await callWithKey(system, token, "GET", "/api/v1/briefings/meetings");
    expect(listed.status).toBe(200);
    const list = listed.body as { meetings: Array<{ eventId: string }> };
    expect(list.meetings.length).toBeGreaterThan(0);
    const entry = briefingKey().entries.find((candidate) => candidate.subjectKey === "BRF-MEETING-01" && candidate.filterCase === "default")!;
    const one = await callWithKey(system, token, "POST", "/api/v1/briefings", { subject: { kind: "meeting", id: list.meetings[0].eventId }, timeFrame: entry.timeFrame, roleIds: entry.roleIds });
    expect(one.status).toBe(200);
    const asked = system.outlook.calendar.mock.selectsAsked(system.outlook.calendar.runId).slice(before);
    expect(asked.length).toBeGreaterThanOrEqual(2);
    for (const select of asked) {
      expect(select.split(","), select).not.toContain("body");
      expect(select.toLowerCase()).not.toContain("bodypreview");
    }
  }, 120_000);

  it("nfr_prv_03 no event body text reaches a reply, a log line or the access log", async () => {
    const owner = ownerId("evo-007-network-engager");
    const token = await system.tokenFor(owner);
    const events = system.outlook.calendar.mock.calendar(system.outlook.calendar.runId, owner);
    const bodies = events.map((event) => (event as unknown as { body?: { content?: string } }).body?.content ?? "").filter((text) => text.length > 20);
    // Not vacuous: the mock's events do hold body text.
    expect(bodies.length).toBeGreaterThan(0);
    const entry = briefingKey().entries.find((candidate) => candidate.subjectKey === "BRF-MEETING-01" && candidate.filterCase === "default")!;
    const subject = plannedMeetings().find((meeting) => meeting.subjectKey === "BRF-MEETING-01")!.subject;
    const event = events.find((candidate) => candidate.subject === subject)!;
    const replies = [
      await callWithKey(system, token, "GET", "/api/v1/briefings/meetings"),
      await callWithKey(system, token, "POST", "/api/v1/briefings", { subject: { kind: "meeting", id: event.id }, timeFrame: entry.timeFrame, roleIds: entry.roleIds }),
    ];
    expect(replies[1].status).toBe(200);
    const everything = [...replies.map((reply) => reply.text), ...logLines, JSON.stringify(system.records.accessLogRows())].join("\n");
    for (const text of bodies) expect(everything).not.toContain(text);
  }, 120_000);

  it("sc_009 the meetings list needs a signed-in caller", async () => {
    const reply = await callBackend(system, "", "GET", "/api/v1/briefings/meetings", {});
    expect(reply.status).toBe(401);
  }, 60_000);
});
