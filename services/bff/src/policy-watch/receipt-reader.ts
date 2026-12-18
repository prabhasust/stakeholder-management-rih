// F-045 T076 (FR-010, NFR-SEC-A11, US3-7; ADR-F045-03; contracts/policy-watch-ports.md section 4): reads one submission receipt from the
// consultation portal (CON-16) for a person who is looking at a consultation.
//   - A receipt is read only with a `DecidedSight`: proof that the caller's own read, through F-006, found the consultation. Only
//     `decidedSightFor` makes one, and it needs a reader made for a signed-in caller. A job, a schedule or a `tick` has no such reader,
//     so none of them can call the portal for a receipt (the type stops it, and T-RCP-UNIT-01 checks that).
//   - Every portal failure becomes one of four words (`busy`, `slow`, `unavailable`, `bad_reply`) and `not_found` is its own answer.
//   - The receipt id is never put in an error or a log line: it is handled as not published (DEC-F037-16).
import type { ConsultationPortalPort, PublicSourceCallContext, SubmissionReceipt } from "../../../../connectors/public-sources/port";
import type { RegisterReader } from "../register/register-reads";
import type { ReceiptPortalServices } from "./routes";

declare const sightBrand: unique symbol;

/** Shows that this caller's own read found this consultation. Made only by `decidedSightFor`. */
export interface DecidedSight {
  readonly [sightBrand]: true;
  readonly itemId: string;
}

export type ReceiptFailureKind = "busy" | "slow" | "unavailable" | "bad_reply";

export type ReceiptRead =
  | { kind: "fresh"; receipt: SubmissionReceipt }
  | { kind: "not_found" }
  | { kind: "failed"; failureKind: ReceiptFailureKind };

/** The most CON-16 calls one list request may make, whatever the number of rows or receipts (DEC-F045-07). Every try counts. */
export const MOST_PORTAL_CALLS_PER_LIST = 10;

/**
 * Reads the item as the caller. Gives a sight when the caller may open it, and none when it is hidden, missing or the read failed:
 * a read that failed is not a yes.
 */
export async function decidedSightFor(reader: Pick<RegisterReader, "readOne">, itemId: string): Promise<DecidedSight | undefined> {
  const read = await reader.readOne("watch-item", itemId, ["title"]);
  if (!read.ok || read.value === undefined) return undefined;
  return { itemId } as DecidedSight;
}

/**
 * The sight of an item a reader has just returned as the signed-in user (the item page's own read, or a row of the list): the read already
 * decided that the caller may open it, so no second read is made. Pass only a row that came from a `RegisterReader` read.
 */
export function decidedSightOfReadRow(row: { id: string }): DecidedSight {
  return { itemId: row.id } as DecidedSight;
}

/** What a read that was not made for lack of calls says: the receipt keeps its stored status (`receiptCheck: not_checked`). */
export type ReceiptTry = ReceiptRead | { kind: "not_checked" };

/**
 * Reads one receipt, trying each portal port in order and stopping at the first that holds it (ADR-F045-04). In the started system there is one port,
 * so one receipt costs one call; a showcase run adds one port per active engine run. Every try takes one call from the request's cap, and a try
 * that cannot be made leaves the receipt unread. A failure ends the reading: the next port is not asked to cover for it.
 */
export async function readReceiptAcrossPorts(
  decidedSight: DecidedSight, receiptId: string, portal: ReceiptPortalServices | undefined, cap?: PortalCallCap, trace?: ReceiptTrace,
): Promise<ReceiptTry> {
  if (portal === undefined) return { kind: "failed", failureKind: "unavailable" };
  // The door's request id goes to the portal as the call's own, so one id follows a request from the browser to the target (FR-014).
  const context: PublicSourceCallContext = trace !== undefined && UUID_V4.test(trace.requestId)
    ? { ...portal.context, requestContext: { requestIdentifier: trace.requestId } } : portal.context;
  for (const port of portal.ports()) {
    if (cap !== undefined && !cap.take()) return { kind: "not_checked" };
    const read = await readReceiptForViewer(decidedSight, receiptId, port, context);
    if (read.kind === "failed") trace?.writeLine(JSON.stringify({ diagnostic: "receipt_check_failed", requestId: trace.requestId, failureKind: read.failureKind }));
    if (read.kind !== "not_found") return read;
  }
  return { kind: "not_found" };
}

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** The request id of the door call, and where a failed check writes its one line: the failure word and the request id, never the receipt id (DEC-F037-16). */
export interface ReceiptTrace {
  requestId: string;
  writeLine: (line: string) => void;
}

/** The trace of one door call, writing to the services' diagnostic sink (standard output by default). */
export function receiptTraceOf(services: { writeDiagnosticLine?: (line: string) => void }, requestId: string): ReceiptTrace {
  return { requestId, writeLine: services.writeDiagnosticLine ?? ((line) => { process.stdout.write(`${line}\n`); }) };
}

/** Counts the calls one request makes to the portal, so a list stays within its cap. */
export interface PortalCallCap {
  /** True while a call may still be made; asking takes one call from the cap. */
  take(): boolean;
  readonly used: number;
}

export function portalCallCap(most: number): PortalCallCap {
  let used = 0;
  return {
    take() {
      if (used >= most) return false;
      used += 1;
      return true;
    },
    get used() { return used; },
  };
}

const FAILURE_WORDS: Record<string, ReceiptFailureKind> = {
  throttled: "busy",
  timeout: "slow",
  unavailable: "unavailable",
  bad_data: "bad_reply",
  not_allowed: "unavailable",
  unauthorised: "unavailable",
  forbidden: "unavailable",
};

export async function readReceiptForViewer(
  decidedSight: DecidedSight,
  receiptId: string,
  portal: ConsultationPortalPort,
  context: PublicSourceCallContext,
): Promise<ReceiptRead> {
  // The sight is only checked by type; touching it here keeps it a real argument rather than a decoration.
  if (decidedSight.itemId.length === 0) return { kind: "failed", failureKind: "unavailable" };
  const result = await portal.readSubmissionReceipt(context, receiptId);
  if (result.status === "success") return { kind: "fresh", receipt: result.value };
  if (result.error.category === "not_found") return { kind: "not_found" };
  // Any other category is a failure the viewer sees as "unavailable", the safe word.
  return { kind: "failed", failureKind: FAILURE_WORDS[result.error.category] ?? "unavailable" };
}
