// F-020 T037 (FR-002, FR-003, FR-022, FR-025, FR-026; data-model sections 1.5, 7 and 8): the request step of the proposal door.
// It settles which fields the assistant is asked for (the AI switch, each field's mode and the column profile), asks CON-11
// once as the user within the question budget, and turns a failure into the outcome the entry records. It stores nothing.
import type { CaptureAiField, CaptureProposalReply, CaptureProposalRequest } from "../../../../../connectors/assistant/port";
import type { UserAccess } from "../../../../../packages/access-model";
import type { VerifiedClaims } from "../../auth/token-verifier";
import { defaultModeOf } from "../../assistant/ai-enabled-fields";
import { readAiSwitch } from "../../assistant/ai-switch";
import { withinBudget, type AssistantServices } from "../../assistant/ask-route";
import { failureViewOf } from "../../assistant/answer-view";
import type { UserRecordStore } from "../../records/records-gateway";
import { FIELD_ORDER } from "./proposal-checks";
import type { SourceFields } from "./proposal-source";

const FIELD_MODE_COLUMNS = ["table", "column", "mode", "approvedBy", "approvedOn"];
const MODES_PAGE_SIZE = 100;

export type FieldChoice =
  /** `suggest` is every capture field in Suggest mode (PC-08); `asked` is those, less sentiment for a user without the profile. */
  | { kind: "fields"; suggest: ReadonlySet<string>; asked: CaptureAiField[] }
  /** The switch is off, or every field is Off: nothing is sent (FR-025). */
  | { kind: "switched_off" }
  | { kind: "unavailable" };

/**
 * The fields to ask for, read as the user now. A field with no mode row has its default mode: Suggest, except sentiment,
 * which is Off until a person switches it on (SM-01). PC-09 keeps sentiment from a user without the column profile either way.
 */
export async function chooseFields(store: Pick<UserRecordStore, "listRecords">, user: Pick<UserAccess, "holdsColumnProfile">): Promise<FieldChoice> {
  const aiSwitch = await readAiSwitch(store);
  if (aiSwitch.kind === "unavailable") return { kind: "unavailable" };
  if (!aiSwitch.enabled) return { kind: "switched_off" };
  const modes = await store.listRecords("ai-field-mode", { fields: FIELD_MODE_COLUMNS, pageSize: MODES_PAGE_SIZE });
  if (modes.status === "failure") return { kind: "unavailable" };
  const rowsOf = modes.value.records.filter((row) => row.table === "capture-item");
  const modeOf = (field: string): string => String(rowsOf.find((row) => row.column === field)?.mode ?? defaultModeOf("capture-item", field));
  const suggest = new Set(FIELD_ORDER.filter((field) => modeOf(field) !== "off"));
  if (suggest.size === 0) return { kind: "switched_off" };
  const asked = FIELD_ORDER.filter((field) => suggest.has(field) && (field !== "sentiment" || user.holdsColumnProfile));
  return { kind: "fields", suggest, asked };
}

/** Why no proposal came: the outcome the entry records, and the view says `not_available` for each. */
export type AskFailure = "ai_unavailable" | "throttled" | "timeout" | "bad_data";

export type AskResult = { kind: "reply"; reply: CaptureProposalReply } | { kind: "failed"; outcome: AskFailure };

/**
 * Asks CON-11 once, as the signed-in user, with the proposal's own request identifier. A user the assistant holds no token
 * for is `ai_unavailable` and nothing is sent. The assistant's own throttle is not passed on as a 429 (FR-024).
 */
export async function askForProposal(
  assistant: AssistantServices, claims: VerifiedClaims, requestIdentifier: string, source: SourceFields, requestedFields: CaptureAiField[],
): Promise<AskResult> {
  const userToken = assistant.assistantTokenFor(claims);
  if (userToken === undefined) return { kind: "failed", outcome: "ai_unavailable" };
  const request = { ...source, requestIdentifier, requestedFields } as CaptureProposalRequest;
  const asked = await withinBudget(assistant.connector.proposeCaptureFields(request, {
    identity: { kind: "signed-in", reference: claims.oid }, userToken, requestContext: { requestIdentifier },
  }));
  if (asked === "budget_exceeded") return { kind: "failed", outcome: "timeout" };
  if (asked.status === "failure") return { kind: "failed", outcome: failureViewOf(asked.error.category).aiOutcome };
  return { kind: "reply", reply: asked.value };
}
