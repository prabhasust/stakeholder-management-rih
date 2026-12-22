// F-030 T013 (FR-001 to FR-009, FR-014, FR-015, FR-023, FR-034 to FR-037; contracts/briefing-bff.openapi.yaml `generateBriefing`):
// makes a briefing pack for one subject, as the signed-in user. Every record is read as the user, so a pack can never hold what the
// user may not open. Nothing is stored. AI lines (ai-lines.ts) are asked for only when the person may act on them and the switch and mode are on;
// when none survives, Relationship history comes from records (FR-037).
import { randomUUID } from "node:crypto";
import { decideAction } from "../../../../packages/access-model";
import type { RegisterReader } from "../register/register-reads";
import { loggedAsOneRead } from "../access/access-logging-steps";
import { factsOf } from "../access/record-facts";
import { logRefusal } from "../access/refusal-log";
import { holdsBusinessRole } from "../admin/usage-marks";
import { problemOfStoreFailure } from "../api/register-problems";
import { aiLineDepsOf, meetingSubjectIdOf } from "./ai-line-deps";
import { aiNoticesOf, builtLineOf, proposeAiLines, readAiSetting, withAiLines } from "./ai-lines";
import { notAllowed, notFound, ok, readerOf, refused, unavailable, UUID, type BriefingDoor, type BriefingDoorCall, type BriefingDoorOutcome, type BriefingDoorServices } from "./briefing-doors";
import { CAPS } from "./caps";
import { holdsCreateGrant } from "./create-right";
import type { PackNotice } from "./briefing-messages";
import { matchInvitees, readOwnMeeting } from "./meetings-door";
import { readMeetingPackInputs, readPackInputs, TIME_FRAMES, type PackInputs, type TimeFrame } from "./pack-build";
import type { SectionLines } from "./pack-types";
import { cutToCaps, packViewOf, type BriefingPackView } from "./pack-view";
import { processSealer } from "./process-sealer";
import { readRoles, StoreReadFailed } from "./subject-reads";

const SUBJECT_KINDS = ["person", "organisation", "issue", "meeting"] as const;
const PRINTABLE_ASCII = /^[\x20-\x7e]+$/;

interface GenerateRequest { kind: (typeof SUBJECT_KINDS)[number]; id: string; timeFrame: TimeFrame; roleIds: string[] }

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** The first property of `value` that is not in `allowed`, so the refusal can name it. */
const unknownPropertyOf = (value: Record<string, unknown>, allowed: readonly string[]): string | undefined => Object.keys(value).find((name) => !allowed.includes(name));

/** The request checked against the contract's limits, or the name of the first field at fault (never its value). */
export function generateRequestOf(body: unknown): { request: GenerateRequest } | { field: string } {
  if (!isObject(body)) return { field: "body" };
  const extra = unknownPropertyOf(body, ["subject", "timeFrame", "roleIds"]);
  if (extra !== undefined) return { field: extra.slice(0, 60) };
  const { subject, timeFrame, roleIds } = body;
  if (!isObject(subject)) return { field: "subject" };
  const extraSubject = unknownPropertyOf(subject, ["kind", "id"]);
  if (extraSubject !== undefined) return { field: `subject.${extraSubject}`.slice(0, 60) };
  const kind = SUBJECT_KINDS.find((candidate) => candidate === subject.kind);
  if (kind === undefined) return { field: "subject.kind" };
  const id = subject.id;
  const idIsGood = typeof id === "string" && id.length >= 1 && id.length <= 512 && (kind === "meeting" ? PRINTABLE_ASCII.test(id) : UUID.test(id));
  if (!idIsGood) return { field: "subject.id" };
  const frame = TIME_FRAMES.find((candidate) => candidate === timeFrame);
  if (frame === undefined) return { field: "timeFrame" };
  const rolesAreGood = Array.isArray(roleIds) && roleIds.length <= CAPS.read.roleIds && roleIds.every((role) => typeof role === "string" && UUID.test(role)) && new Set(roleIds).size === roleIds.length;
  if (!rolesAreGood) return { field: "roleIds" };
  return { request: { kind, id, timeFrame: frame, roleIds: (roleIds as string[]).map((role) => role.toLowerCase()) } };
}

/**
 * The AI lines of a pack and the notices that go with them: one call to the assistant for the candidates the pack would show, then the
 * checks of data-model section 7. A backend with no assistant says AI is unavailable and asks nobody.
 */
async function askForAiLines(
  services: BriefingDoorServices, call: BriefingDoorCall, reader: RegisterReader,
  pack: { packId: string; kind: GenerateRequest["kind"]; subjectId: string; inputs: PackInputs; inviteeIds: string[] | undefined; request: GenerateRequest },
): Promise<{ lines: SectionLines; notices: PackNotice[] } | "log_failed"> {
  const deps = aiLineDepsOf(services, call, reader);
  if (deps === undefined) return { lines: pack.inputs.lines, notices: ["ai-unavailable"] };
  // The candidates are taken from what the pack would show, so the assistant is never offered a record the cut would drop.
  const shown = cutToCaps(pack.inputs.lines, pack.inputs.subjectSource);
  const sections = Object.fromEntries(shown.sections.map((section) => [section.id, section.lines])) as SectionLines;
  const result = await proposeAiLines(deps, {
    packId: pack.packId, subject: { kind: pack.kind, id: pack.subjectId, source: pack.inputs.subjectSource }, inviteeIds: pack.inviteeIds,
    timeFrame: pack.request.timeFrame, roleIds: pack.request.roleIds, sections,
  }, meetingSubjectIdOf);
  if (result.kind === "log_failed") return "log_failed";
  return { lines: withAiLines(pack.inputs.lines, result.lines.map((line) => builtLineOf(line, "ai-draft"))), notices: result.notices };
}

export const generateBriefingDoor: BriefingDoor = async (services, call): Promise<BriefingDoorOutcome> => {
  const asked = generateRequestOf(call.body);
  if ("field" in asked) return refused(asked.field);
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  // The hub administrator, compliance reviewer and support administrator hold no business view right, elevated or not (FR-014).
  if (!holdsBusinessRole(user.roles as never)) {
    await logRefusal(services.access, { objectId: call.claims.oid, requestId: call.requestId, action: "read", receipt: "role" });
    return notAllowed;
  }
  const { kind } = asked.request;

  try {
    const roles = await readRoles(reader);
    const stakeholderRoles = new Set(roles.filter((role) => role.side === "stakeholder").map((role) => role.id.toLowerCase()));
    if (!asked.request.roleIds.every((role) => stakeholderRoles.has(role))) return refused("roleIds");

    // A store failure on the switch or the mode is a 503 with nothing partial, not a pack that guesses (FR-023).
    const setting = await readAiSetting(services, call);
    if (setting === "unreadable") return unavailable;

    const run = async (): Promise<BriefingDoorOutcome> => {
      const now = (services.now ?? (() => new Date()))();
      // A meeting is briefed from the caller's own calendar: the one event is read again as the caller, and its invitees are matched to people.
      let inputs: PackInputs | undefined;
      let meetingNotices: PackNotice[] = [];
      let inviteeIds: string[] | undefined;
      if (kind === "meeting") {
        const meeting = await readOwnMeeting(services, call, reader, now, asked.request.id);
        if (meeting === "unavailable") return unavailable;
        if (meeting === undefined) return notFound;
        const { invitees, invited } = await matchInvitees(reader, meeting.addresses);
        // The invitees left out are said once, with nothing about who they are or whether a match exists.
        if (invited > invitees.length) meetingNotices = ["some-invitees-not-covered"];
        inviteeIds = invitees.map((invitee) => invitee.id);
        const { timeFrame, roleIds } = asked.request;
        inputs = await readMeetingPackInputs(reader, { eventId: meeting.eventId, title: meeting.title, invitees, timeFrame, roleIds, callerOid: call.claims.oid }, now);
      } else {
        inputs = await readPackInputs(reader, { ...asked.request, kind }, now);
      }
      // A subject the user may not open is answered exactly as one that does not exist (AM-04).
      if (inputs === undefined) return notFound;

      const mayCreate = holdsCreateGrant(user, inputs.subjectSource.scope);
      // Offered to a person who may act on them, with the switch and the mode on (data-model section 7). Nothing is asked of anyone else.
      const aiAvailable = mayCreate && setting === "on";
      const packId = randomUUID();
      let lines = inputs.lines;
      let aiNotice: PackNotice[] = [...aiNoticesOf(mayCreate, setting === "on" ? "on" : "off"), ...meetingNotices];
      if (aiAvailable) {
        const proposed = await askForAiLines(services, call, reader, { packId, kind, subjectId: inputs.subject.id, inputs, inviteeIds, request: asked.request });
        // An entry or the log rows could not be written: nothing is sent (fail closed, T-AI-07).
        if (proposed === "log_failed") return unavailable;
        lines = proposed.lines;
        aiNotice = [...aiNotice, ...proposed.notices];
      }
      const view = packViewOf(processSealer(), lines, {
        subject: { kind, id: inputs.subject.id, title: inputs.title, source: inputs.subjectSource }, packId,
        timeFrame: asked.request.timeFrame, roleIds: asked.request.roleIds, callerOid: call.claims.oid, now, mayCreate, notices: aiNotice,
        aiAvailable, readCapReached: inputs.readCapReached, ...(inviteeIds === undefined ? {} : { inviteeIds }),
        mayExportEverything: (sources) => sources.every((source) => decideAction(user, "export", factsOf(source.table, { scope: source.scope, sensitivity: source.sensitivity })).allowed),
      });
      return view === undefined ? unavailable : ok(view satisfies BriefingPackView);
    };
    const answered = await loggedAsOneRead(reader.request, "generateBriefing", run, (reply) => reply.kind === "ok");
    // The one read entry could not be written: nothing is sent (fail closed).
    return "kind" in answered ? answered : { kind: "problem", problem: problemOfStoreFailure(answered, "one") };
  } catch (error) {
    if (error instanceof StoreReadFailed) return { kind: "problem", problem: problemOfStoreFailure(error.failure, "one") };
    throw error;
  }
};
