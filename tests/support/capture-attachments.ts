// What F-018's attachment tests do on a started system: confirm CAP-C01's email keeping its letter, send a retry as the
// session tick does, and look at the waiting rows, the document rows and the alerts. Test code only.
import { randomUUID } from "node:crypto";
import { fromRow } from "../../connectors/record-store/mapping";
import { seededUsers } from "../../data/synthetic/seeded-users";
import type { TableName } from "../../packages/canonical-model/types";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import type { CaptureDoorCall, CaptureDoorServices } from "../../services/bff/src/api/capture-door-call";
import { createIdempotentReplies } from "../../services/bff/src/api/idempotent-replies";
import { confirmCaptureItemDoor, retryWaitingAttachmentsDoor } from "../../services/bff/src/api/capture-write-doors";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { createRegisterReader } from "../../services/bff/src/register/register-reads";
import type { StartedSystem } from "../helpers/started-system";
import { captureUserOn, confirmBodyOf, firstOf } from "./capture-calls";
import { messagesOf } from "./capture-pack-seeds";

export type Row = Record<string, unknown>;

export const MINUTE = 60_000;

/** The one file of CAP-C01's email that can be stored. */
export const letterName = (): string => messagesOf("CAP-C01")[0].message.attachments[0].name;

/** The id that email has in its owner's mailbox on the mail mock. */
export const letterMessageId = (): string => firstOf("CAP-C01").reference;

/** CAP-C01's email, saved and opened by its owner. */
export async function openedLetterEmail(system: StartedSystem) {
  const { userId, reference } = firstOf("CAP-C01");
  const user = await captureUserOn(system, userId);
  const review = await user.saveAndOpen(reference);
  return { user, userId, review };
}

/** Confirms CAP-C01 keeping its letter. `changes` overrides fields of the confirm, for example the sensitivity. */
export async function confirmKeepingLetter(system: StartedSystem, changes: Row = {}) {
  const { user, userId, review } = await openedLetterEmail(system);
  const body = { ...confirmBodyOf(review, [letterName()]), ...changes };
  const reply = await user.confirmWith(review.body.id, review.body.version, body);
  if (reply.status !== 201) throw new Error(`The confirm failed: ${reply.status} ${reply.text}`);
  return { user, userId, reply, interactionId: reply.body.interactionId as string, scope: String(body.scope) };
}

type CaptureUser = Awaited<ReturnType<typeof captureUserOn>>;

/** What the session tick sends for waiting attachments. */
export const retry = (user: CaptureUser) =>
  user.post("/waiting-attachments/retries", undefined, { "idempotency-key": randomUUID() });

/**
 * One request of a user to a capture door below HTTP, at a time the test chooses. The record store, mail, documents and
 * labels mocks are the started ones.
 */
export function belowHttp(system: StartedSystem, userId: string, now: Date = new Date()) {
  const user = seededUsers().find((seeded) => seeded.hubUserId === userId)!;
  const { access, securityEvents } = system.backendParts();
  const services: CaptureDoorServices = {
    access, securityEvents, now: () => now, settingsReader: createAccessSettingsReader(),
    diagnostics: createAccessDiagnostics(() => undefined), replies: { kept: createIdempotentReplies(), inFlight: new Map() },
    cursorKey: undefined, calendarMatchingSwitchedOn: false,
  };
  const claims = { oid: userId, groups: user.groupIds } as never;
  const requestId = randomUUID();
  const reader = createRegisterReader(services, claims, requestId, access.registerStore)!;
  const callOf = (route: CaptureDoorCall["route"], body: unknown, headers: CaptureDoorCall["headers"]): CaptureDoorCall =>
    ({ claims, requestId, route, query: new URLSearchParams(), body, headers });

  /** The retry door's reply body: `{state, stored, stillWaiting, failed}`. */
  async function retryDue(): Promise<Row> {
    const call = callOf({ operation: "retryWaitingAttachments", kind: "write" }, undefined, { idempotencyKey: randomUUID() });
    const outcome = await retryWaitingAttachmentsDoor(services, call, reader);
    if (outcome.kind !== "ok") throw new Error(`The retry failed: ${JSON.stringify(outcome)}`);
    return outcome.body as Row;
  }

  /** Confirms an item and returns the new interaction's id and each kept file's state. */
  async function confirm(itemId: string, version: string, body: unknown) {
    const call = callOf(
      { operation: "confirmCaptureItem", id: itemId, kind: "write" }, body, { idempotencyKey: randomUUID(), ifMatch: version },
    );
    const outcome = await confirmCaptureItemDoor(services, call, reader);
    if (outcome.kind !== "ok") throw new Error(`The confirm failed: ${JSON.stringify(outcome)}`);
    return outcome.body as { interactionId: string; attachments: Array<{ name: string; state: string }> };
  }

  return { services, reader, retryDue, confirm };
}

/** CAP-C01 confirmed below HTTP at `now`, keeping its letter. The time of the confirm is returned for later retries. */
export async function confirmLetterBelowHttp(system: StartedSystem, now: Date = new Date()) {
  const { userId, review } = await openedLetterEmail(system);
  const body = confirmBodyOf(review, [letterName()]);
  const reply = await belowHttp(system, userId, now).confirm(review.body.id, review.body.version, body);
  const retryAt = (minutes: number) => belowHttp(system, userId, new Date(now.getTime() + minutes * MINUTE)).retryDue();
  const waiting = () => waitingRowsOf(system, reply.interactionId)[0];
  return { userId, ...reply, scope: body.scope, retryAt, waiting };
}

const rowsOf = (system: StartedSystem, table: string, entitySet: string): Row[] =>
  system.records.readRows(entitySet).map((row): Row => fromRow(table as TableName, row));

export const waitingRowsOf = (system: StartedSystem, interactionId: string): Row[] =>
  rowsOf(system, "waiting-attachment", "srih_waitingattachments").filter((row) => row.interaction === interactionId);

export const documentRowsNamed = (system: StartedSystem, title: string): Row[] =>
  rowsOf(system, "document", "srih_documents").filter((row) => row.title === title);

/** The support alerts raised about one row. */
export const alertsFor = async (system: StartedSystem, rowId: unknown) =>
  (await system.hubSecurityEvents()).filter((event) => event.type === "flow.failed" && event.record?.id === rowId);

/** The reason of each of those alerts. */
export const alertReasonsFor = async (system: StartedSystem, rowId: unknown) =>
  (await alertsFor(system, rowId)).map((event) => /step=([a-z_]+)/.exec(String(event.detail))?.[1]);
