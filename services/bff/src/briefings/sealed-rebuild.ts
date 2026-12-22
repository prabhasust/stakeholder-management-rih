// F-030 (FR-010, FR-018, FR-033; research R-08): what a review and an export share. The seal holds no wording, so both open the seal,
// read the pack's records again as the user, rebuild every "From records" line and keep only the lines the seal says the person saw,
// word for word. A line whose source the user can no longer open, or whose words changed, is dropped and the pack says so.
import { logRefusal } from "../access/refusal-log";
import type { UserAccess } from "../../../../packages/access-model";
import type { RegisterReader } from "../register/register-reads";
import { rebuildAiLines } from "./ai-line-rebuild";
import { aiNoticesOf, withAiLines } from "./ai-lines";
import type { PackNotice } from "./briefing-messages";
import { notAllowed, notFound, sealProblemOf, type BriefingDoorCall, type BriefingDoorOutcome, type BriefingDoorServices } from "./briefing-doors";
import { firstUnexportable, holdsCreateGrant } from "./create-right";
import { inviteesOfSeal, readOwnMeeting } from "./meetings-door";
import { readMeetingPackInputs, readPackInputs, TIME_FRAMES, type PackInputs, type TimeFrame } from "./pack-build";
import { packViewOf, type BriefingPackView } from "./pack-view";
import type { Source } from "./pack-types";
import { processSealer } from "./process-sealer";
import { SealRefused, type SealLine, type SealPayload } from "./seal";
import { holdsBusinessRole } from "../admin/usage-marks";

export interface OpenedSeal { sealed: SealPayload }

/**
 * The person's right to work with a pack, then the seal. A refusal is logged and answered; otherwise the opened seal is given.
 * `action` is what the refusal is logged as: a review is a create, an export is an export.
 */
export async function openSealOf(
  services: BriefingDoorServices, requestId: string, claimsOid: string, user: UserAccess, seal: string, action: "create" | "export",
): Promise<SealPayload | BriefingDoorOutcome> {
  if (!holdsBusinessRole(user.roles as never) || !holdsCreateGrant(user)) {
    await logRefusal(services.access, { objectId: claimsOid, requestId, action, receipt: "role" });
    return notAllowed;
  }
  try {
    return processSealer().open(seal, claimsOid);
  } catch (error) {
    if (!(error instanceof SealRefused)) throw error;
    await logRefusal(services.access, { objectId: claimsOid, requestId, action, receipt: "action" });
    return sealProblemOf(error.reason);
  }
}

/** The pack as the seal describes it, rebuilt from the records now; undefined when the subject can no longer be opened. */
export async function rebuildSealed(
  reader: RegisterReader, user: UserAccess, sealed: SealPayload, now: Date, review: { reviewedBy?: string; reviewedOn?: string }, setting: "on" | "off",
  door: { services: BriefingDoorServices; call: BriefingDoorCall },
  /** The words of an AI line when the request brings them (an edit, or the confirmed texts of an export); a line with none keeps the placeholder. */
  textOf: (line: SealLine) => string | undefined = () => undefined,
): Promise<{ view: BriefingPackView; sources: Source[] } | BriefingDoorOutcome> {
  const kind = sealed.subject.kind;
  const timeFrame = TIME_FRAMES.find((candidate) => candidate === sealed.timeFrame) as TimeFrame;
  let inputs: PackInputs | undefined;
  let meetingNotices: PackNotice[] = [];
  if (kind === "meeting") {
    // The seal names the matched invitees, so the pack is rebuilt from them; the calendar is asked again only for the event's subject,
    // and only while the switch and the caller's opt-in are still on (otherwise nothing is read and the answer is 404).
    const meeting = await readOwnMeeting(door.services, door.call, reader, now, sealed.subject.id);
    if (meeting === "unavailable") return { kind: "problem", problem: { kind: "unavailable" } };
    if (meeting === undefined) return notFound;
    const invitees = await inviteesOfSeal(reader, sealed.subject.inviteeIds ?? []);
    if (meeting.addresses.length > invitees.length) meetingNotices = ["some-invitees-not-covered"];
    inputs = await readMeetingPackInputs(reader, { eventId: meeting.eventId, title: meeting.title, invitees, timeFrame, roleIds: sealed.roleIds, callerOid: sealed.oid }, now);
  } else {
    inputs = await readPackInputs(reader, { kind, id: sealed.subject.id, timeFrame, roleIds: sealed.roleIds }, now);
  }
  if (inputs === undefined) return notFound;

  const mayCreate = holdsCreateGrant(user, inputs.subjectSource.scope);
  const ai = await rebuildAiLines(door.services, door.call, reader, sealed, textOf);
  if (ai.logFailed) return { kind: "problem", problem: { kind: "unavailable" } };
  // The pack as the seal has it: its AI lines (those whose sources still pass) in place of, or after, the lines from records.
  const lines = withAiLines(inputs.lines, ai.lines, ai.heldSummary);
  const notices: PackNotice[] = [...aiNoticesOf(mayCreate, setting), ...meetingNotices, ...(ai.droppedAny ? ["lines-dropped-access" as const] : [])];
  const sources: Source[] = [];
  const view = packViewOf(processSealer(), lines, {
    subject: { kind, id: inputs.subject.id, title: inputs.title, source: inputs.subjectSource },
    timeFrame: sealed.timeFrame, roleIds: sealed.roleIds, callerOid: sealed.oid, now, mayCreate, notices, aiAvailable: sealed.aiAvailable,
    readCapReached: inputs.readCapReached, review: { sealed, ...review },
    mayExportEverything: (drawn) => { sources.push(...drawn); return firstUnexportable(user, drawn) === undefined; },
  });
  return view === undefined ? { kind: "problem", problem: { kind: "unavailable" } } : { view, sources };
}

/** True when what `rebuildSealed` gave is a door answer (a problem), not a pack. */
export const isOutcome = (value: unknown): value is BriefingDoorOutcome => typeof value === "object" && value !== null && "kind" in value;
