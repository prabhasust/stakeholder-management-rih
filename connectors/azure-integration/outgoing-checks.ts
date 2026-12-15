// What every publish and workflow call must pass before the network is used (F-040 FR-007, FR-008, FR-009;
// port contract "Input rules", in its order). Only the six hub fields ever go on; nothing is sent partly.
import { filterDataClasses } from "../shared/data-class-filter";
import { toMessageBody, type MessagingContract } from "./mapping";
import { failed, succeeded, type Failure, type Outcome } from "./outcome";
import type { HubEventMessage } from "./port";

export interface OutgoingRules {
  contract: MessagingContract;
  approvedDataClasses: readonly string[];
  maximumMessageBytes: number;
}

export interface CheckedMessage {
  outcome: Outcome<HubEventMessage>;
  /** Fields that were dropped, by name only. */
  omittedFieldNames: string[];
}

export function checkOutgoingMessage(rules: OutgoingRules, message: HubEventMessage): CheckedMessage {
  const fieldNames = Object.keys(rules.contract.fieldClasses);
  const input = message as unknown as Record<string, unknown>;
  const hubFields = Object.fromEntries(fieldNames.map((name) => [name, input[name]])) as unknown as HubEventMessage;
  const extraNames = Object.keys(input).filter((name) => !fieldNames.includes(name));
  const refuse = (failure: Failure): CheckedMessage => ({ outcome: failure, omittedFieldNames: extraNames });

  const shapeProblem = shapeRefusal(rules.contract, hubFields);
  if (shapeProblem) return refuse(shapeProblem);
  if (Buffer.byteLength(JSON.stringify(toMessageBody(hubFields))) > rules.maximumMessageBytes) {
    return refuse(failed("bad_data", { reason: "message_too_large" }));
  }

  if (rules.approvedDataClasses.length === 0) return refuse(failed("forbidden", { reason: "no_approved_data_class: SYS-020" }));
  const filtered = filterDataClasses({
    value: input,
    approvedDataClasses: rules.contract.fieldClasses,
    targetApprovedDataClasses: [...rules.approvedDataClasses],
    // Simulated mode stays on this computer; sandbox is refused by the settings unless its region is Australian.
    processingLocation: "Australia",
  });
  const missing = fieldNames.find((name) => filtered.omittedFieldNames.includes(name));
  if (missing) return refuse(failed("forbidden", { reason: `required_field_not_approved: ${missing}` }));

  if (hubFields.scope !== "hub-wide" || hubFields.sensitivity === "restricted") {
    return refuse(failed("forbidden", { reason: "record_scope_not_allowed" }));
  }
  return { outcome: succeeded(hubFields), omittedFieldNames: filtered.omittedFieldNames };
}

/** The first field that does not fit the contract. An event kind about a person has its own reason. */
function shapeRefusal(contract: MessagingContract, message: HubEventMessage): Failure | undefined {
  const missing = Object.entries(message).find(([, value]) => value === undefined)?.[0];
  const field = missing ?? contract.openApi.validateDetailed("HubEventMessageWithId", message)[0]?.property;
  if (field === undefined) return undefined;
  return failed("bad_data", { fieldName: field, reason: field === "eventKind" ? "event_kind_not_allowed" : undefined });
}
