// T021 (FR-024; data-model.md section 5): each refusal reason is answered with the problem type and field stated there.
import { describe, expect, it } from "vitest";
import { problemOfRiskRefusal, RISK_REFUSALS, type RiskRefusal } from "../../services/bff/src/api/risk-problems";

/** data-model.md section 5, row by row. A field in brackets is one the door names for the request at hand. */
const EXPECTED: Array<[RiskRefusal, string, string | undefined, string?]> = [
  ["owner_cannot_own", "bad_request", "owner"],
  ["escalation_not_allowed", "not_allowed", undefined],
  ["closed_cannot_escalate", "bad_request", "level"],
  ["escalated_cannot_close", "bad_request", "status"],
  ["escalated_cannot_archive", "bad_request", "state"],
  ["note_required", "bad_request", "note"],
  ["not_escalated", "bad_request", "escalated"],
  ["retired_value", "bad_request", "category", "category"],
  ["wrong_side_role", "bad_request", "role"],
  ["record_not_found", "bad_request", "person", "person"],
  ["not_on_this_risk", "not_found", undefined],
  ["risk_archived", "bad_request", "state"],
  ["already_related", "bad_request", "record", "record"],
  ["matrix_invalid", "bad_request", "cells", "cells"],
  ["contact_not_hub_user", "bad_request", "contacts"],
];

describe("T021 risk refusal reasons (FR-024)", () => {
  it("fr_024 the map holds exactly the reasons of data-model section 5", () => {
    expect([...RISK_REFUSALS].sort()).toEqual(EXPECTED.map(([reason]) => reason).sort());
  });

  it.each(EXPECTED)("fr_024 %s is answered %s", (reason, kind, field, named) => {
    expect(problemOfRiskRefusal(reason, named)).toEqual(field === undefined ? { kind } : { kind, field });
  });
});
