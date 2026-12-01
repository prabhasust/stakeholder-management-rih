// CON-09 field mapping, in one place (CF-03, FR-010): the copied Power Automate shapes in, the canonical flow run out.
// A reply that does not match the contract exactly, including any undeclared property, is refused (bad_data).

/** The one contract file the flows mock and CON-09 both read (SIM-MCK-01, API-03). */
export const FLOWS_CONTRACT_PATH = "contracts/power-automate/flows.openapi.yaml";

export type FlowRunStatus = "running" | "succeeded" | "failed" | "cancelled";

/** The canonical flow run (data-model.md "Flow and flow run"). */
export interface FlowRunView {
  flowName: string;
  runName: string;
  status: FlowRunStatus;
  startTime: string;
  endTime?: string;
  triggerName: string;
  clientTrackingId: string;
}

const STATUS_BY_COPIED_VALUE: Record<string, FlowRunStatus> = {
  Running: "running",
  Succeeded: "succeeded",
  Failed: "failed",
  Cancelled: "cancelled",
};

const NAME_PATTERN = /^[A-Za-z0-9-]{1,64}$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** True when the object has every required key and no key outside the allowed ones. */
function hasKeys(value: Record<string, unknown>, required: readonly string[], optional: readonly string[] = []): boolean {
  const keys = Object.keys(value);
  return required.every((key) => keys.includes(key)) && keys.every((key) => required.includes(key) || optional.includes(key));
}

function isDateTime(value: unknown): value is string {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

/** Maps one copied `FlowRun` reply to the canonical flow run, or returns nothing when it does not match. */
export function parseFlowRun(flowName: string, body: unknown): FlowRunView | undefined {
  if (!isPlainObject(body) || !hasKeys(body, ["name", "properties"])) return undefined;
  const { name, properties } = body;
  if (typeof name !== "string" || !NAME_PATTERN.test(name) || !isPlainObject(properties)) return undefined;
  if (!hasKeys(properties, ["status", "startTime", "trigger", "correlation"], ["endTime"])) return undefined;

  const status = typeof properties.status === "string" ? STATUS_BY_COPIED_VALUE[properties.status] : undefined;
  const { trigger, correlation } = properties;
  if (!status || !isDateTime(properties.startTime)) return undefined;
  if (properties.endTime !== undefined && !isDateTime(properties.endTime)) return undefined;
  if (!isPlainObject(trigger) || !hasKeys(trigger, ["name"]) || typeof trigger.name !== "string" || trigger.name.length > 64) return undefined;
  if (!isPlainObject(correlation) || !hasKeys(correlation, ["clientTrackingId"])) return undefined;
  if (typeof correlation.clientTrackingId !== "string" || correlation.clientTrackingId.length > 128) return undefined;

  return {
    flowName,
    runName: name,
    status,
    startTime: properties.startTime,
    ...(properties.endTime === undefined ? {} : { endTime: properties.endTime as string }),
    triggerName: trigger.name,
    clientTrackingId: correlation.clientTrackingId,
  };
}

/** Maps a copied `FlowRunPage`. Returns nothing when any run, or the page itself, does not match. */
export function parseFlowRunPage(flowName: string, body: unknown): { runs: FlowRunView[]; nextLink?: string } | undefined {
  if (!isPlainObject(body) || !hasKeys(body, ["value"], ["nextLink"]) || !Array.isArray(body.value) || body.value.length > 50) return undefined;
  if (body.nextLink !== undefined && (typeof body.nextLink !== "string" || body.nextLink.length > 1024)) return undefined;
  const runs: FlowRunView[] = [];
  for (const item of body.value) {
    const run = parseFlowRun(flowName, item);
    if (!run) return undefined;
    runs.push(run);
  }
  return { runs, ...(body.nextLink === undefined ? {} : { nextLink: body.nextLink }) };
}

/** True for the copied error body `{ error: { code, message } }`. */
export function isErrorBody(body: unknown): boolean {
  if (!isPlainObject(body) || !hasKeys(body, ["error"]) || !isPlainObject(body.error)) return false;
  return hasKeys(body.error, ["code", "message"]) && typeof body.error.code === "string" && typeof body.error.message === "string";
}
