// F-030 T013 (FR-010, FR-012, FR-033; contracts/briefing-bff.openapi.yaml `actOnAiLine`): confirm, edit or remove one AI line.
// A line that is not an AI line in the seal is answered 400 with `field: lineId`, the same reply for every case so nothing is hinted (T-SEAL-05).
// The checks are in the order the contract gives: the shape of the request, the person's right, the seal, then the line. A change writes ONE
// AI Suggestion log row through F-020's log writer (create only, never an update) before the reply; the new pack is built again from the seal.
import { loggedAsOneRead } from "../access/access-logging-steps";
import { logRefusal } from "../access/refusal-log";
import { holdsBusinessRole } from "../admin/usage-marks";
import { problemOfStoreFailure } from "../api/register-problems";
import { citedRecordsOf } from "./ai-line-rebuild";
import { briefingRowOf, writeBriefingRows } from "./ai-log-rows";
import { readAiSetting } from "./ai-lines";
import { notAllowed, ok, readerOf, refused, sealProblemOf, unavailable, UUID, type BriefingDoor, type BriefingDoorOutcome } from "./briefing-doors";
import { CAPS } from "./caps";
import { holdsCreateGrant } from "./create-right";
import { processSealer } from "./process-sealer";
import { isOutcome, rebuildSealed } from "./sealed-rebuild";
import { BriefingBadRequest, digestOf, requireAiLine, SealRefused, type SealLine, type SealPayload } from "./seal";
import { StoreReadFailed } from "./subject-reads";

const ACTIONS = ["confirm", "edit", "remove"] as const;
const LINE_ID = /^[0-9a-f]{16}$/;
// Plain text only: control characters other than a line break are refused (contract AiLineActionRequest.text).
const HAS_CONTROL_CHARACTER = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** The field at fault in the request, or nothing when it is well formed. */
function badFieldOf(body: unknown): string | undefined {
  if (!isObject(body)) return "body";
  const extra = Object.keys(body).find((name) => !["seal", "lineId", "action", "text"].includes(name));
  if (extra !== undefined) return extra.slice(0, 60);
  if (typeof body.seal !== "string" || body.seal.length < 1 || body.seal.length > CAPS.seal) return "seal";
  if (typeof body.lineId !== "string" || !LINE_ID.test(body.lineId)) return "lineId";
  const action = ACTIONS.find((candidate) => candidate === body.action);
  if (action === undefined) return "action";
  if (action === "edit") {
    const text = body.text;
    if (typeof text !== "string" || text.length < 1 || text.length > CAPS.editedAiText || HAS_CONTROL_CHARACTER.test(text)) return "text";
  } else if (body.text !== undefined) {
    return "text";
  }
  return undefined;
}

export const actOnAiLineDoor: BriefingDoor = async (services, call): Promise<BriefingDoorOutcome> => {
  const bad = badFieldOf(call.body);
  if (bad !== undefined) return refused(bad);
  if (call.headers?.idempotencyKey === undefined || !UUID.test(call.headers.idempotencyKey)) return refused("Idempotency-Key");
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  // An Executive or Approver holds no create grant: refused and logged, before the seal is looked at (Story 5, scenario 7).
  if (!holdsBusinessRole(user.roles as never) || !holdsCreateGrant(user)) {
    await logRefusal(services.access, { objectId: call.claims.oid, requestId: call.requestId, action: "create", receipt: "role" });
    return notAllowed;
  }
  const { seal, lineId, action, text } = call.body as { seal: string; lineId: string; action: (typeof ACTIONS)[number]; text?: string };
  let sealed: SealPayload;
  let held: SealLine;
  try {
    sealed = processSealer().open(seal, call.claims.oid);
    held = requireAiLine(sealed, lineId);
  } catch (error) {
    if (error instanceof SealRefused) return sealProblemOf(error.reason);
    if (error instanceof BriefingBadRequest) return refused(error.field);
    throw error;
  }
  // A confirm of a line that is already confirmed changes nothing and writes nothing (the seal is stateless, so a repeat can arrive).
  const changes = !(action === "confirm" && held.state === "ai-confirmed");
  const next = sealAfter(sealed, held, action, text);
  const target = logTargetOfSeal(sealed);
  if (target === undefined) return unavailable;

  try {
    const setting = await readAiSetting(services, call);
    if (setting === "unreadable") return unavailable;
    // The log row first: if it cannot be written the action is refused and the seal stays as it was (FR-012). It is written by F-020's log writer,
    // attributed to the signed-in user, whose create right was checked above. A repeat names the same row and writes no second (data-model section 8).
    if (changes) {
      const row = briefingRowOf({
        packId: sealed.packId, lineId, action: ROW_ACTION[action], sequence: call.headers.idempotencyKey, target, user: call.claims.oid,
        references: citedRecordsOf(sealed, held).map((record) => `${record.table}:${record.id}`), time: (services.now ?? (() => new Date()))().toISOString(),
      });
      if (!(await writeBriefingRows(services.access, call.requestId, [row]))) return { kind: "problem", problem: { kind: "log_unavailable" } };
    }
    const run = async (): Promise<BriefingDoorOutcome> => {
      const now = (services.now ?? (() => new Date()))();
      const rebuilt = await rebuildSealed(reader, user, next, now, {}, setting, { services, call }, (line) => (line.lineId === lineId && action === "edit" ? text : undefined));
      return isOutcome(rebuilt) ? rebuilt : ok(rebuilt.view);
    };
    const answered = await loggedAsOneRead(reader.request, "actOnAiLine", run, (reply) => reply.kind === "ok");
    return "kind" in answered ? answered : { kind: "problem", problem: problemOfStoreFailure(answered, "one") };
  } catch (error) {
    if (error instanceof StoreReadFailed) return { kind: "problem", problem: problemOfStoreFailure(error.failure, "one") };
    throw error;
  }
};

const ROW_ACTION = { confirm: "accepted", edit: "edited", remove: "rejected" } as const;

/** The seal after the action: the line confirmed, its words' digest replaced by the edit's, or the line gone. The pack is a draft again. */
function sealAfter(sealed: SealPayload, held: SealLine, action: (typeof ACTIONS)[number], text: string | undefined): SealPayload {
  const lines = sealed.lines.flatMap((line): SealLine[] => {
    if (line.lineId !== held.lineId) return [line];
    if (action === "remove") return [];
    return [action === "confirm" ? { ...line, state: "ai-confirmed" } : { ...line, state: "ai-edited", digest: digestOf(text!) }];
  });
  const { reviewedBy: _by, reviewedOn: _on, ...rest } = sealed;
  return { ...rest, status: "ai-draft", lines };
}

/** The record the log row names: the pack's subject, or for a meeting its first matched invitee. Undefined when a meeting has none. */
function logTargetOfSeal(sealed: SealPayload): { table: "person" | "organisation" | "issue"; id: string } | undefined {
  const { kind, id, inviteeIds } = sealed.subject;
  if (kind === "meeting") return inviteeIds?.[0] === undefined ? undefined : { table: "person", id: inviteeIds[0] };
  return { table: kind, id };
}
