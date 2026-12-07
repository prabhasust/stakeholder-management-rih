// The mail mock's machine-readable description (SIM-MCK-02, mail-mock.md): what it copies, the rules it applies, its
// self-throttle Proposal and what it leaves out. T-MCK-03 checks it.
import { SELF_THROTTLE } from "./self-throttle";

export interface OutlookMockRule {
  id: string;
  summary: string;
}

export interface OutlookMockDescription {
  mockVersion: string;
  copies: string;
  rules: OutlookMockRule[];
  selfThrottle: typeof SELF_THROTTLE;
  leftOut: string[];
}

export function describeMailMock(): OutlookMockDescription {
  return {
    mockVersion: "1.0.0",
    copies: "Microsoft Graph v1.0 message and attachment (outlook-mail-graph.openapi.yaml 1.0.0) [Confirm]",
    rules: [
      { id: "OM-01", summary: "A user reads only the messages in their own mailbox; another user's id gets the same 404 as a missing id." },
      { id: "OM-02", summary: "Only a run-bound token this mock issued, of kind delegated; 401 otherwise, 403 for another kind." },
      { id: "OM-03", summary: "Every route is under /me; there is no /users/ route." },
      { id: "OM-06", summary: "More than 30 requests by one user in 1,000 ms get 429 with Retry-After 1 (Proposal)." },
      { id: "OM-07", summary: "The scenario engine intake refuses anything above sensitive." },
      { id: "OM-08", summary: "Content is returned unchanged and never acted on." },
    ],
    selfThrottle: { ...SELF_THROTTLE },
    leftOut: [
      "List of a mailbox",
      "Search of a mailbox",
      "Send, reply and forward",
      "Change, move, mark and delete",
      "Mail change notifications (subscriptions on messages)",
      "The scope claim check on the token (DEC-F017-17)",
      "Real throttling limits",
      "Folders other than the inbox",
      "MIME content ($value)",
      "Large-attachment upload sessions",
    ],
  };
}
