// F-030 T023 (FR-011, FR-018, FR-021, FR-034; contracts/briefing-bff.openapi.yaml `markBriefingReviewed`): marks a pack Reviewed. The service
// decides, not the page: the person holds a create grant, no AI line is still a draft or edited, and the pack has at least one source.
// Every record is read again as the user and the lines rebuilt, so a line the user can no longer open, or whose words changed, is left out
// (research R-08). The reply prints the reviewer's display name and today's Canberra date. One read entry is written; nothing is stored.
import { canberraDateOf } from "../../../../packages/commitment-rules";
import { loggedAsOneRead } from "../access/access-logging-steps";
import { logRefusal } from "../access/refusal-log";
import { problemOfStoreFailure } from "../api/register-problems";
import { readerOf, refused, unavailable, type BriefingDoor, type BriefingDoorOutcome, ok } from "./briefing-doors";
import { readAiSetting } from "./ai-lines";
import { CAPS } from "./caps";
import { isOutcome, openSealOf, rebuildSealed } from "./sealed-rebuild";
import { StoreReadFailed } from "./subject-reads";

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** The field at fault in a request that should hold only a seal. */
export function sealOnlyFieldOf(body: unknown): string | undefined {
  if (!isObject(body)) return "body";
  const extra = Object.keys(body).find((name) => name !== "seal");
  if (extra !== undefined) return extra.slice(0, 60);
  return typeof body.seal === "string" && body.seal.length >= 1 && body.seal.length <= CAPS.seal ? undefined : "seal";
}

export const markBriefingReviewedDoor: BriefingDoor = async (services, call): Promise<BriefingDoorOutcome> => {
  const bad = sealOnlyFieldOf(call.body);
  if (bad !== undefined) return refused(bad);
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const opened = await openSealOf(services, call.requestId, call.claims.oid, user, (call.body as { seal: string }).seal, "create");
  if (isOutcome(opened)) return opened;
  const notReady: BriefingDoorOutcome = { kind: "problem", problem: { kind: "not_ready" } };
  // An AI line still to confirm keeps the pack a draft. None can be in a seal while the AI lines are shut (ai-lines.ts).
  if (opened.lines.some((line) => line.kind === "ai" && line.state !== "ai-confirmed")) {
    await logRefusal(services.access, { objectId: call.claims.oid, requestId: call.requestId, action: "create", receipt: "action" });
    return notReady;
  }

  try {
    const setting = await readAiSetting(services, call);
    if (setting === "unreadable") return unavailable;
    const run = async (): Promise<BriefingDoorOutcome> => {
      const now = (services.now ?? (() => new Date()))();
      const rebuilt = await rebuildSealed(reader, user, opened, now, { reviewedBy: call.claims.name ?? "", reviewedOn: canberraDateOf(now) }, setting, { services, call });
      if (isOutcome(rebuilt)) return rebuilt;
      // A pack with no source has nothing to review (A-12).
      if (rebuilt.view.counts.fromRecords === 0) return notReady;
      return ok(rebuilt.view);
    };
    const answered = await loggedAsOneRead(reader.request, "markBriefingReviewed", run, (reply) => reply.kind === "ok");
    if (!("kind" in answered)) return { kind: "problem", problem: problemOfStoreFailure(answered, "one") };
    if (answered.kind === "problem" && answered.problem.kind === "not_ready") {
      await logRefusal(services.access, { objectId: call.claims.oid, requestId: call.requestId, action: "create", receipt: "action" });
    }
    return answered;
  } catch (error) {
    if (error instanceof StoreReadFailed) return { kind: "problem", problem: problemOfStoreFailure(error.failure, "one") };
    throw error;
  }
};
