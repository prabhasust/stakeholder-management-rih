// Asking for one record to be sent, and delivering it later (data-model §3, §4; FR-012, FR-013). Only a named user's
// request ever creates a send. Between asking and delivering, anything may have changed, so everything is checked
// again and nothing is sent in part.
import { randomUUID } from "node:crypto";
import type { OutboundGate, SaasSender, SaasSendRequestStore, SendableRecord, SourceRecordReader } from "./ports";
import {
  CLASS_RAISE_ORDER,
  type DataClass, type FilteredFields, type OutboundRecord, type SendRefusalDetail, type SendRequest, type SendSource,
} from "./types";

export interface RequestSendDeps {
  gate: OutboundGate;
  sources: SourceRecordReader;
  requests: SaasSendRequestStore;
}

export interface DeliverDeps extends RequestSendDeps {
  sender: SaasSender;
}

export type RequestSendAnswer =
  | "not_found"
  | { state: "refused"; sendRequestId: string; refusalDetail: SendRefusalDetail }
  | { state: "pending"; sendRequestId: string };

/** F-012's `ItemOutcome`, declared here so this module imports no service. */
export type SaasItemOutcome =
  | { status: "done"; result: unknown; retries: number; omittedFieldNames: string[]; refusedRecipientCount: number }
  | { status: "waiting"; retries: number; omittedFieldNames: string[]; refusedRecipientCount: number };

const NOTHING_TO_REPORT = { omittedFieldNames: [], refusedRecipientCount: 0 };

const sendSourceOf = (record: OutboundRecord): SendSource => ({
  ...record.source,
  ...(record.fieldClasses ? { fieldClasses: record.fieldClasses } : {}),
});

const highestClass = (classes: readonly DataClass[]): DataClass =>
  CLASS_RAISE_ORDER[Math.max(...classes.map((dataClass) => CLASS_RAISE_ORDER.indexOf(dataClass)))] as DataClass;

export async function requestSend(
  deps: RequestSendDeps,
  input: { requestedBy: { userId: string }; requestIdentifier: string; sourceItemRef: string },
): Promise<RequestSendAnswer> {
  const request: SendRequest = {
    sendRequestId: randomUUID(),
    requestedBy: { userId: input.requestedBy.userId },
    requestIdentifier: input.requestIdentifier,
    requestedAt: new Date().toISOString(),
    filteredFields: {},
    source: { itemRef: input.sourceItemRef },
    state: "pending",
  };
  const refuse = async (refusalDetail: SendRefusalDetail): Promise<RequestSendAnswer> => {
    await deps.requests.put({ ...request, state: "refused", refusalDetail });
    return { state: "refused", sendRequestId: request.sendRequestId, refusalDetail };
  };

  // Checked before the read: with nowhere allowed to send, the source is not even opened.
  const target = deps.gate.checkTarget();
  if (target !== "ok") return refuse(target);
  const record = await deps.sources.read(input.requestedBy, input.sourceItemRef);
  if (record === "not_found") return "not_found";
  request.source = sendSourceOf(record);
  const filtered = await deps.gate.filter(record);
  if (filtered.status === "refused") return refuse(filtered.refusalDetail);

  await deps.requests.put({
    ...request,
    filteredFields: filtered.keptFields,
    heldDataClass: highestClass(Object.values(filtered.effectiveClasses)),
  });
  return { state: "pending", sendRequestId: request.sendRequestId };
}

const sortedEntries = (classes: Record<string, DataClass> | undefined): string => JSON.stringify(Object.entries(classes ?? {}).sort());

const customValue = (fields: FilteredFields, name: string): string | undefined =>
  fields.customFields?.find((field) => field.name === name)?.value;

function hasChanged(request: SendRequest, current: OutboundRecord): boolean {
  const { source, filteredFields: held } = request;
  const classificationChanged = source.scope !== current.source.scope
    || source.sensitivity !== current.source.sensitivity
    || source.dataClass !== current.source.dataClass
    || sortedEntries(source.fieldClasses) !== sortedEntries(current.fieldClasses);
  const valueChanged = (held.title !== undefined && held.title !== current.title)
    || (held.date !== undefined && held.date !== current.date)
    || (held.customFields ?? []).some((field) => customValue(current, field.name) !== field.value);
  return classificationChanged || valueChanged;
}

const stillPasses = (held: FilteredFields, kept: FilteredFields): boolean =>
  (held.title === undefined || kept.title !== undefined)
  && (held.date === undefined || kept.date !== undefined)
  && (held.customFields ?? []).every((field) => customValue(kept, field.name) !== undefined);

/** The reason to give up, or the record to send: the held fields only, with the source's classification. */
async function recheck(deps: DeliverDeps, request: SendRequest): Promise<SendRefusalDetail | SendableRecord> {
  const target = deps.gate.checkTarget();
  if (target !== "ok") return target;
  const current = await deps.sources.read(request.requestedBy, request.source.itemRef);
  if (current === "not_found") return "source_missing";
  if (hasChanged(request, current)) return "source_changed";
  const filtered = await deps.gate.filter(current);
  if (filtered.status === "refused" || !stillPasses(request.filteredFields, filtered.keptFields)) return "no_field_passes";
  return { ...request.filteredFields, fieldClasses: current.fieldClasses, source: current.source };
}

export async function deliverPendingSend(deps: DeliverDeps, request: SendRequest, attempts: number): Promise<SaasItemOutcome> {
  // The retry limit that uses the attempt count is applied with the held-aside rules (data-model §4.3).
  void attempts;
  const checked = await recheck(deps, request);
  if (typeof checked === "string") {
    await deps.requests.put({ ...request, state: "not_sent", refusalDetail: checked });
    return { status: "done", result: { state: "not_sent", refusalDetail: checked }, retries: 0, ...NOTHING_TO_REPORT };
  }
  // The user's request identifier, not the run's, so the product's log traces the send to that request.
  const context = { requestContext: { requestIdentifier: request.requestIdentifier }, actingAs: "service" as const };
  const sent = await deps.sender.sendRecord(context, { sendRequestId: request.sendRequestId, record: checked });
  if (sent.status === "failure") return { status: "waiting", retries: sent.retryCount, ...NOTHING_TO_REPORT };

  await deps.requests.put({ ...request, state: "delivered", productId: sent.value.productId });
  return {
    status: "done", result: { state: "delivered", productId: sent.value.productId }, retries: sent.retryCount, ...NOTHING_TO_REPORT,
  };
}
