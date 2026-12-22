// The Teams mock's machine-readable description (SIM-MCK-17, teams-mock.md): what it copies, the rules it applies, its own
// request limit (a Proposal) and what it leaves out, each with who carries it. T-MCK-14 checks it, and checks that it says
// what `mock-specifications/teams-mock.md` says.
import { DEFAULT_REQUEST_LIMIT, type RequestLimit } from "./self-throttle";

export interface TeamsMockRule {
  id: string;
  summary: string;
}

export interface TeamsMockLeftOut {
  item: string;
  /** Who takes it on or confirms it: a later release, another feature, or a person in the sandbox. */
  carrier: string;
}

export interface TeamsMockDescription {
  mockVersion: string;
  copies: string;
  /** `info.version` of the contract file the mock and the connector both read. */
  contractVersion: string;
  rules: TeamsMockRule[];
  requestLimit: RequestLimit & { label: "Proposal"; reason: string };
  leftOut: TeamsMockLeftOut[];
}

export function describeTeamsMock(contractVersion: string, limit: RequestLimit): TeamsMockDescription {
  return {
    mockVersion: "1.0.0",
    copies: "Microsoft Graph v1.0 sendActivityNotification (teams-activity-graph.openapi.yaml) [Confirm]",
    contractVersion,
    rules: [
      { id: "TM-01", summary: "Only a run-bound mock token of kind service; 401 for a token this mock did not issue, 403 for another kind." },
      { id: "TM-02", summary: "A notification is held under its recipient and seen only by them; the request log shows a message only for its recipient." },
      { id: "TM-03", summary: "The recipient must be a tenant user: a seeded hub user is one; a seeded guest gets 403; anyone else gets 404." },
      { id: "TM-04", summary: "More requests than the limit in the window get 429 with Retry-After (a Proposal, a setting of the mock)." },
      { id: "TM-05", summary: "No de-duplication: a repeat is a second message, and duplicate mode holds two copies." },
      { id: "TM-06", summary: "A seed whose pack version differs from the pack's refuses to load; reset returns the seed state." },
      { id: "TM-07", summary: "The teams.meeting intake holds a meeting and transcript at or below general, hosted by the side the step says; no connector route serves it." },
    ],
    requestLimit: { ...DEFAULT_REQUEST_LIMIT, ...limit },
    leftOut: [
      { item: "Post a message to a channel or chat", carrier: "Release 2, no carrier yet (OI-F032-R2CARRIERS)" },
      { item: "Signal that a meeting ended", carrier: "Release 2 (OI-F032-R2CARRIERS)" },
      { item: "Return a transcript", carrier: "Release 2 (FS-R2-08, OI-F032-R2CARRIERS)" },
      { item: "Read chat", carrier: "Release 2 (OI-F032-R2CARRIERS)" },
      { item: "Tab sign-in context", carrier: "F-018 (FS-CAP-08)" },
      { item: "Real permission and consent checks", carrier: "A person, in the sandbox (OI-01)" },
      { item: "Real throttling numbers and Retry-After values", carrier: "A person, in the sandbox, and F-036" },
      { item: "Teams app installation needed for the activity type", carrier: "A person, in the sandbox" },
    ],
  };
}
