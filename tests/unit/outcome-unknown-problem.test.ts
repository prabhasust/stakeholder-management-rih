// T001 (TS-38; FR-030, FR-031, FR-034; CR-F013-02 part B): a scope change that timed out or was throttled may or may
// not have been applied. Its reply must carry its own problem type, so the web app can tell it apart by type and never
// by title text (G3 item 5). Status, title and detail stay as F-006 sends them today.
// Every problem kind the backend can send must also be on F-006's shared type list (RDC-07).
import type { ServerResponse } from "node:http";
import { describe, expect, it } from "vitest";
import { sendProblem, type ProblemKind } from "../../services/bff/src/api/problem";
import { compileOpenApiSchema, loadOpenApi } from "../helpers/contract-validator";

const REQUEST_ID = "00000000-0000-4000-8000-0000000000aa";

/** Every kind the backend sends. `satisfies` makes the type checker fail if a kind is added and not listed here. */
const EVERY_KIND = {
  not_signed_in: true, not_allowed: true, bad_request: true, throttled: true, identity_unavailable: true,
  not_found: true, unavailable: true, log_unavailable: true, conflict: true, incomplete_settings: true, outcome_unknown: true,
  token_predates_change: true,
  // F-019 CR-F019-04 adds these three to F-006's shared list.
  timeout: true, bad_data: true, auto_not_available: true,
  // F-051 CR-F051-04: the count behind Home's charts stops rather than send a partial count.
  count_limit_reached: true,
  // F-041 CR-F041-03 adds these three.
  not_sent: true, payload_too_large: true, unsupported_media_type: true,
  // F-018: Outlook throttled the hub; it is sent as the `throttled` type with status 503.
  source_throttled: true,
  // F-020 CR-F020-02 (c): sentiment cannot be switched on outside a simulation.
  privacy_sign_off_required: true,
  // F-030: the briefing seal and export refusals.
  export_not_allowed: true, seal_not_valid: true, seal_not_yours: true, not_ready: true, not_reviewed: true, too_large: true,
  // F-022 CR-F022-01 G: a business rule refused the change.
  refused: true,
} satisfies Record<ProblemKind, true>;

interface CapturedReply {
  status: number;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

/** Calls `sendProblem` on a stand-in response and gives back what a caller would receive. */
function replyFor(kind: ProblemKind): CapturedReply {
  const headers: Record<string, string> = {};
  let text = "";
  const response = {
    statusCode: 0,
    setHeader(name: string, value: string) { headers[name.toLowerCase()] = value; },
    end(chunk: string) { text = chunk; },
  };
  sendProblem(response as unknown as ServerResponse, kind, REQUEST_ID);
  return { status: response.statusCode, headers, body: JSON.parse(text) as Record<string, unknown> };
}

const validateProblem = compileOpenApiSchema(loadOpenApi("access-bff.openapi.yaml", "specs/006-access-model/contracts"), "Problem");

describe("TS-38 outcome_unknown has its own problem type", () => {
  it("fr_034 the reply's type is urn:srih:problem:outcome_unknown, never unavailable", () => {
    expect(replyFor("outcome_unknown").body.type).toBe("urn:srih:problem:outcome_unknown");
  });

  it("fr_031 status, title and detail are the same as F-006 sends today", () => {
    const reply = replyFor("outcome_unknown");
    expect(reply.status).toBe(503);
    expect(reply.body).toMatchObject({
      status: 503,
      title: "The hub could not confirm the change: the outcome is unknown.",
      detail: "Open the record again to see whether it changed before you try again.",
      requestId: REQUEST_ID,
    });
    expect(reply.headers["content-type"]).toBe("application/problem+json");
  });

  it("fr_031 the reply validates against F-006's Problem schema", () => {
    const body = replyFor("outcome_unknown").body;
    expect(validateProblem(body), JSON.stringify(validateProblem.errors)).toBe(true);
  });
});

// F-030's six kinds are typed by F-030's own contract (contracts/briefing-bff.openapi.yaml, Problem). F-006's contract is not
// changed by F-030: its shared list stays as approved, and these kinds are checked against the contract that declares them.
const BRIEFING_KINDS: readonly ProblemKind[] = ["export_not_allowed", "seal_not_valid", "seal_not_yours", "not_ready", "not_reviewed", "too_large"];
const validateBriefingProblem = compileOpenApiSchema(loadOpenApi("briefing-bff.openapi.yaml", "specs/030-one-click-briefing-pack/contracts"), "Problem");

describe("RDC-07 every problem kind the backend sends is on F-006's shared list", () => {
  it.each((Object.keys(EVERY_KIND) as ProblemKind[]).filter((kind) => !BRIEFING_KINDS.includes(kind)))("fr_030 %s validates against F-006's Problem schema", (kind) => {
    const body = replyFor(kind).body;
    expect(validateProblem(body), JSON.stringify(validateProblem.errors)).toBe(true);
  });

  it.each(BRIEFING_KINDS)("F-030 %s validates against F-030's Problem schema", (kind) => {
    const body = replyFor(kind).body;
    expect(validateBriefingProblem(body), JSON.stringify(validateBriefingProblem.errors)).toBe(true);
  });
});
