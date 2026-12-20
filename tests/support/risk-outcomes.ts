// F-023 T093 (FR-027): turns one `outcomes` entry of the risk answer key into the request its door takes, and the
// reason the key gives into the reply a caller gets. The key says what is tried and by whom; nothing here decides
// whether it should work. Test-only.
import type { RiskAnswerKey } from "../../data/synthetic/risk-answer-key";
import type { DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { riskDoors, riskLayout } from "./risk-doors";

export type KeyOutcome = RiskAnswerKey["entries"][number]["outcomes"][number];

/** A version for a record the user cannot read: their request must be refused before the version is looked at. */
const UNREAD_VERSION = "W/\"unread\"";

interface Versioned { version: string }
interface PageVersions extends Versioned {
  people: Array<Versioned & { linkId: string }>;
  related: Array<Versioned & { relationId: string }>;
}

/** The risk's page as the acting user reads it, or undefined when they may not open it. */
async function readPage(system: StartedSystem, token: string, riskId: string): Promise<PageVersions | undefined> {
  const reply = await riskDoors.get(system, token, riskId);
  return reply.status === 200 ? (reply.body as unknown as PageVersions) : undefined;
}

/** The version of a link or relation: as the acting user sees it, else as the S&E lead does. */
async function partVersion(system: StartedSystem, token: string, riskId: string, find: (page: PageVersions) => Versioned | undefined) {
  const own = await readPage(system, token, riskId);
  const lead = await readPage(system, await system.tokenFor(riskLayout().userIds.lead), riskId);
  return (own && find(own))?.version ?? (lead && find(lead))?.version ?? UNREAD_VERSION;
}

type Input = Record<string, unknown>;

/**
 * Prepares the request of one outcome: reads the versions it needs and returns the call that sends it. Reading first
 * lets the caller take the stored state in between, to show that a refused call writes nothing.
 */
export async function prepareOutcome(system: StartedSystem, userId: string, outcome: KeyOutcome): Promise<() => Promise<DoorReply>> {
  const token = await system.tokenFor(userId);
  const input = (outcome.input ?? {}) as Input;
  const riskId = String(input.riskId);
  const send = (method: "POST" | "PUT" | "PATCH", path: string, body: unknown, version?: string) => () =>
    riskDoors.change(system, token, method, path, body, { version });
  const onRisk = async (method: "POST" | "PUT" | "PATCH", tail: string, body: unknown) =>
    send(method, `/${riskId}${tail}`, body, (await readPage(system, token, riskId))?.version ?? UNREAD_VERSION);

  switch (outcome.attempt) {
    case "create": return send("POST", "", input);
    case "update": return onRisk("PATCH", "", { actions: "Checked against the answer key." });
    case "owner-change": return onRisk("PUT", "/owner", { owner: input.owner });
    case "close": return onRisk("POST", "/close", undefined);
    case "archive": return onRisk("POST", "/archive", undefined);
    case "escalate": return onRisk("PUT", "/escalation", { level: input.level });
    case "clear": return onRisk("POST", "/escalation/clear", input.note === undefined ? {} : { note: input.note });
    case "link-person": return send("POST", `/${riskId}/people`, { person: input.person, role: input.role });
    case "relate": return send("POST", `/${riskId}/related`, { table: input.table, record: input.record });
    case "end-link": {
      const version = await partVersion(system, token, riskId, (page) => page.people.find((link) => link.linkId === input.linkId));
      return send("POST", `/${riskId}/people/${input.linkId}/end`, undefined, version);
    }
    case "end-relation": {
      const version = await partVersion(system, token, riskId, (page) => page.related.find((each) => each.relationId === input.relationId));
      return send("POST", `/${riskId}/related/${input.relationId}/end`, undefined, version);
    }
    case "change-matrix": {
      const settings = (await riskDoors.settings(system, token)).body as { matrixVersion: string };
      const matrix = riskLayout().matrices[input.configurationId as keyof ReturnType<typeof riskLayout>["matrices"]];
      return send("PUT", "/settings/matrix", matrix, settings.matrixVersion);
    }
    case "change-contacts": {
      // Only the hub administrator may read a list, so the version is read as the administrator for every user.
      const admin = await system.tokenFor(riskLayout().userIds.admin);
      const list = (await riskDoors.contacts(system, admin, String(input.level))).body as { version: string | null };
      return send("PUT", `/settings/escalation-contacts/${input.level}`, { contacts: input.contacts }, list.version ?? "new");
    }
    default: throw new Error(`The key names an attempt this test cannot send: ${outcome.attempt}`);
  }
}

const CREATED = ["create", "link-person", "relate"];

/** The key gives no field for `already_related`; the contract names the list the record is already in. */
const ALREADY_THERE: Record<string, string> = { "link-person": "link", relate: "relation" };

/** The status and field a caller should get for one outcome of the key. */
export function expectedReply(outcome: KeyOutcome): [number, string | undefined] {
  if (outcome.allowed) return [CREATED.includes(outcome.attempt) ? 201 : 200, undefined];
  if (outcome.refusal === "not_found") return [404, undefined];
  if (outcome.refusal === "not_allowed" || outcome.refusal === "escalation_not_allowed") return [403, undefined];
  if (outcome.refusal === "conflict") return [412, undefined];
  return [400, outcome.refusal === "already_related" ? ALREADY_THERE[outcome.attempt] : outcome.field];
}
