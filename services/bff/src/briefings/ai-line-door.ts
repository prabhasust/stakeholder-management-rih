// F-030 T013 (FR-010, FR-012, FR-033; contracts/briefing-bff.openapi.yaml `actOnAiLine`): confirm, edit or remove one AI line.
// While the AI lines are shut (ai-lines.ts) no seal can hold an AI line, so every valid request names a line that is not there and
// is answered 400 with `field: lineId`, the same reply for every case so nothing is hinted (T-SEAL-05). The checks are in the order
// the contract gives: the shape of the request, the person's right, the seal, then the line. T020 builds the actions themselves.
import { logRefusal } from "../access/refusal-log";
import { holdsBusinessRole } from "../admin/usage-marks";
import { notAllowed, readerOf, refused, sealProblemOf, unavailable, UUID, type BriefingDoor, type BriefingDoorOutcome } from "./briefing-doors";
import { CAPS } from "./caps";
import { holdsCreateGrant } from "./create-right";
import { processSealer } from "./process-sealer";
import { BriefingBadRequest, requireAiLine, SealRefused } from "./seal";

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
  const { seal, lineId } = call.body as { seal: string; lineId: string };
  try {
    requireAiLine(processSealer().open(seal, call.claims.oid), lineId);
  } catch (error) {
    if (error instanceof SealRefused) return sealProblemOf(error.reason);
    if (error instanceof BriefingBadRequest) return refused(error.field);
    throw error;
  }
  // Not reached while no AI line can be in a seal; T020 makes the action here.
  return unavailable;
};
