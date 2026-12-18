// F-035 T060 (FR-015 to FR-018, FR-023, FR-026; contracts/activity-bff.openapi.yaml; data-model.md sections 1.3, 5, 6):
// mentioning colleagues on a record. The steps run in a fixed order so a refusal never says more than it should:
//   1 the path (a record kind and a uuid), the Idempotency-Key header and the body (1 to 10 different uuids and no other
//     property), 400 naming the first at fault; every body fault is `colleagues`;
//   2 the record read as the caller: missing, hidden and removed are the same 404, and nothing is sent;
//   3 each colleague must be a known internal hub user other than the caller, else 400 `colleagues` and nothing is sent to anyone;
//   4 F-006's decision for the caller's own `mention` rows (a role without the right to view business records is refused 403);
//   5 the same key used for other colleagues or another record is 409;
//   6 each colleague is judged on their own access (F-009's groups and F-006's `view` decision): one who may open the record is
//     sent, any other is not sent and given no reason. Each not-sent outcome is written to the access log first, so a log that
//     cannot be written gives 503 `log_unavailable` and no row; then one row for each sent colleague is written.
// A row's id is a UUID v5 of the author, the colleague, the record and the Canberra day, so a retry, a second tab and a second
// send the same day meet the same row. A colleague already reached that day keeps the first send's `mentionKey`.
// Nothing is sent by Teams, mail or any other channel (FR-017); the row is the notice.
import { createHash } from "node:crypto";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, refusal } from "../../../../packages/access-model";
import { refuse, withChangeLogged } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import { mentionKeyOf, mentionRowId } from "../activity/activity-ids";
import { knownHubUsers } from "../activity/colleagues";
import { canberraDayOf } from "../register/organisation-change";
import { accessOfNamedUser, mayOpen } from "../register/owners";
import { hubUserNamesOf } from "../register/register-facts";
import type { HubUserRef } from "../register/register-views";
import { keyOf, once, problem, problemOfWrite, readyReader, refusedAndLogged } from "./register-write-doors";
import {
  notFound, problemOfRead, recordPathProblem, refusedFor, tableOfKind, unavailable, UUID,
  type ActivityDoorCall, type ActivityDoorOutcome, type ActivityDoorServices,
} from "./activity-door-call";

type Reader = NonNullable<Awaited<ReturnType<typeof readyReader>>>;

const MOST_COLLEAGUES = 10;
// What a key was first used for is kept under this name beside the key's reply, so the same key sent for other colleagues or
// another record is found out here (the register's kept-reply rule decides only a repeat of the same request).
const TARGET_OF_KEY = "mention target";
const MENTION_FIELDS = ["mentionKey"];

const now = (services: ActivityDoorServices): Date => services.now?.() ?? new Date();

/** The colleagues of a body: 1 to 10 different uuids, and no other property; or undefined. */
function colleaguesOf(body: unknown): string[] | undefined {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return undefined;
  const entries = Object.entries(body);
  if (entries.length !== 1 || entries[0][0] !== "colleagues") return undefined;
  const list = entries[0][1];
  if (!Array.isArray(list) || list.length < 1 || list.length > MOST_COLLEAGUES) return undefined;
  if (!list.every((one) => typeof one === "string" && UUID.test(one))) return undefined;
  const lowered = list.map((one: string) => one.toLowerCase());
  return new Set(lowered).size === lowered.length ? list : undefined;
}

interface Send {
  table: ReturnType<typeof tableOfKind>;
  record: StoredRecord;
  me: string;
  meName: string;
  colleagues: string[];
  names: Map<string, HubUserRef>;
  key: string;
  operation: string;
}

/** The mention row of one colleague on one record today, read as the caller (the author is a party of it). */
const existingRow = (reader: Reader, id: string) => reader.readOne("mention", id, MENTION_FIELDS);

/** Judges each colleague, logs each not-sent one, then writes the rows. */
async function sendTo(services: ActivityDoorServices, reader: Reader, send: Send): Promise<ActivityDoorOutcome> {
  const groupsOf = services.groupsOfNamedUser!;
  const facts = factsOf(send.table, send.record);
  const sent: string[] = [];
  const notSent: string[] = [];
  for (const colleague of send.colleagues) {
    (mayOpen(accessOfNamedUser(groupsOf, reader.request.settings, colleague), facts) ? sent : notSent).push(colleague);
  }

  // Every not-sent outcome is in the access log before anything is saved (DEC-F035-12; the log is the audit of the refusal).
  for (const colleague of notSent) {
    const decision = decideAction(accessOfNamedUser(groupsOf, reader.request.settings, colleague), "view", facts);
    const logged = await refuse(reader.request, send.operation, "create", storeTableOf("mention"), decision.allowed ? refusal("not_found") : decision);
    if (logged.error.category === "log_unavailable") return problem("log_unavailable");
  }

  const instant = now(services);
  const day = canberraDayOf(instant);
  const mentionKey = mentionKeyOf({ author: send.me, idempotencyKey: send.key });
  for (const colleague of sent) {
    const id = mentionRowId({ author: send.me, recipient: colleague, recordTable: send.table, record: send.record.id, canberraDay: day });
    const earlier = await existingRow(reader, id);
    if (!earlier.ok) return problemOfRead(reader, earlier.failure, "one");
    // A colleague already reached the same day keeps that notice, and its key.
    if (earlier.value !== undefined) continue;
    const written = await withChangeLogged(reader.request, {
      operation: send.operation, action: "create", storeTable: storeTableOf("mention"), id: undefined, newIdOf: () => id,
      call: () => reader.request.store.createRecord("mention", {
        mentionKey, author: send.me, authorName: send.meName, recipient: colleague, recordTable: send.table, record: send.record.id,
        sentOn: instant.toISOString(),
      }, id),
    });
    // Another request writing the same row first is a conflict: the notice exists, which is what was asked for.
    if (written.status === "failure" && written.error.category !== "conflict") return problemOfWrite(reader, written);
  }

  const refOf = (id: string): HubUserRef => send.names.get(id) ?? { id, displayName: "Hub user" };
  return { kind: "ok", status: 201, body: { mentionKey, sent: sent.map(refOf), notSent: notSent.map(refOf) } };
}

/** POST /api/v1/activity/records/{kind}/{id}/mentions */
export async function sendMentionDoor(services: ActivityDoorServices, call: ActivityDoorCall): Promise<ActivityDoorOutcome> {
  const badPath = recordPathProblem(call);
  if (badPath) return badPath;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const colleagues = colleaguesOf(call.body);
  if (colleagues === undefined) return refusedFor("colleague_count");
  const reader = await readyReader(services, call);
  if (!reader || services.groupsOfNamedUser === undefined) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);

  const table = tableOfKind(call.route.kind);
  const found = await reader.readOne(table, call.route.id!, []);
  if (!found.ok) return problemOfRead(reader, found.failure, "one");
  if (found.value === undefined || found.value.removal === "soft-deleted") return notFound;

  // Self, an external person and an id nobody knows are one answer; the caller learns nothing about who exists.
  if (colleagues.some((one) => one.toLowerCase() === user.hubUserId.toLowerCase())) return refusedFor("not_a_colleague");
  const known = await knownHubUsers(reader, colleagues);
  if (!known.ok) return problemOfRead(reader, known.failure, "one");
  if (colleagues.some((one) => !known.value.has(one) && services.isKnownHubUser?.(one) !== true)) return refusedFor("not_a_colleague");

  const decision = decideAction(user, "create", factsOf("mention", { author: user.hubUserId, scope: found.value.scope, sensitivity: found.value.sensitivity }));
  if (!decision.allowed) return refusedAndLogged(reader, call.route.operation, "create", "mention", decision);

  const target = createHash("sha256").update(`${table} ${found.value.id} ${[...colleagues].map((one) => one.toLowerCase()).sort().join(",")}`).digest("hex");
  const sentBefore = services.replies!.kept.replayOf(call.claims.oid, TARGET_OF_KEY, idempotency.key);
  if (sentBefore?.kind === "ok" && (sentBefore.body as { target: string }).target !== target) return refusedFor("key_reused");

  const names = await hubUserNamesOf(reader, [user.hubUserId]);
  if (!names.ok) return problemOfRead(reader, names.failure, "one");
  return once(services, { claims: call.claims, route: { operation: call.route.operation, id: found.value.id } }, idempotency.key, async () => {
    const result = await sendTo(services, reader, {
      table, record: found.value!, me: user.hubUserId, meName: names.value(user.hubUserId).displayName, colleagues, names: known.value,
      key: idempotency.key, operation: call.route.operation,
    });
    if (result.kind === "ok") services.replies!.kept.keep(call.claims.oid, TARGET_OF_KEY, idempotency.key, { kind: "ok", body: { target } });
    return result;
  });
}

