// F-030 T013 (FR-001, B7; contracts/briefing-bff.openapi.yaml `listBriefingIssues`): the issues the caller may open, to choose one to
// brief on until F-022 builds the issue page. Titles and ids only, newest first, at most 50. The reader gives back only rows the user
// may open, so a hidden issue is neither listed nor counted.
import { loggedAsOneRead } from "../access/access-logging-steps";
import { logRefusal } from "../access/refusal-log";
import { holdsBusinessRole } from "../admin/usage-marks";
import { problemOfStoreFailure } from "../api/register-problems";
import { notAllowed, ok, readerOf, refused, unavailable, type BriefingDoor, type BriefingDoorOutcome } from "./briefing-doors";
import { StoreReadFailed } from "./subject-reads";

const MOST_ISSUES = 50;
const MOST_PAGES = 5;
const TEXT_LIMIT = 100;

export const listBriefingIssuesDoor: BriefingDoor = async (services, call): Promise<BriefingDoorOutcome> => {
  const names = new Set(call.query.keys());
  const unknown = [...names].find((name) => name !== "text");
  if (unknown !== undefined) return refused(unknown.slice(0, 60));
  const texts = call.query.getAll("text");
  if (texts.length > 1 || (texts.length === 1 && (texts[0].length < 1 || texts[0].length > TEXT_LIMIT))) return refused("text");
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  if (!holdsBusinessRole(user.roles as never)) {
    await logRefusal(services.access, { objectId: call.claims.oid, requestId: call.requestId, action: "read", receipt: "role" });
    return notAllowed;
  }
  const wanted = texts[0]?.toLowerCase();
  const run = async (): Promise<BriefingDoorOutcome> => {
    const read = await reader.listAll("issue", { fields: ["title", "createdOn"] }, MOST_PAGES);
    if (!read.ok) throw new StoreReadFailed(read.failure);
    const chosen = read.value.rows
      .filter((row) => wanted === undefined || String(row.title ?? "").toLowerCase().includes(wanted))
      .sort((first, second) => String(second.createdOn ?? "").localeCompare(String(first.createdOn ?? "")) || first.id.localeCompare(second.id))
      .slice(0, MOST_ISSUES);
    return ok({ issues: chosen.map((row) => ({ id: row.id, title: String(row.title ?? "").slice(0, 300) })) });
  };
  try {
    const answered = await loggedAsOneRead(reader.request, "listBriefingIssues", run, (reply) => reply.kind === "ok");
    return "kind" in answered ? answered : { kind: "problem", problem: problemOfStoreFailure(answered, "many") };
  } catch (error) {
    if (error instanceof StoreReadFailed) return { kind: "problem", problem: problemOfStoreFailure(error.failure, "many") };
    throw error;
  }
};
