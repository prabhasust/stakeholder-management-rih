// T006 (T-ROLE-02 unit part, R-13; FR-001, FR-004, FR-033, FR-038): one spelling of the roles, the class of each
// record kind (data-model section 2) and the receipt each internal refusal reason gives (data-model section 1).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { kindClassOf, receiptFor, ROLE_IDS, type RefusalReason } from "../../packages/access-model";
import { loadTableSchema } from "../../packages/canonical-model/schemas";
import { TABLE_NAMES, type TableName } from "../../packages/canonical-model/types";

// Data-model section 2, by canonical table name: the expected class of every F-005 table.
const EXPECTED_CLASS: Record<(typeof TABLE_NAMES)[number], string> = {
  organisation: "business", person: "business", interaction: "business", link: "business", issue: "business",
  position: "business", "position-version": "business", commitment: "business", risk: "business", document: "business",
  "risk-escalation": "business", "escalation-event": "business", "risk-relation": "business",
  // F-021 CR-F021-02 part B (T009 expects it, T010 builds it): a commitment's history is of the history class `business`.
  "commitment-history": "business",
  // F-024 CR-F024-02 part B (T008 expects it, T014 builds it): a document's link and history rows are class `business`.
  "document-link": "business", "document-history": "business",
  // F-027 CR-F027-01: a user's saved list filters.
  "personal-view": "business",
  // F-031 CR-F031-02: one user's weekly digest choice.
  "digest-choice": "business",
  // F-035 CR-F035-02 part B: the four tables of the feed, follows, mentions and noted marks are class `business`.
  activity: "business", follow: "business", mention: "business", "noted-mark": "business",
  // F-032 CR-F032-01 (T022): a notification and a Teams choice are record kind `business`, as F-035's party-only rows are. `KindClass` is
  // the access model's record kind, not the privacy data class (general-personal, which is in F-032's data model and privacy notes only).
  // The party columns (`recipient`, `user`) keep every other user, an administrator included, from reading them (RS-48, RS-51).
  notification: "business", "notification-choice": "business",
  "relationship-assignment": "business", assessment: "business", "capture-item": "business", "briefing-pack": "business",
  "briefing-source": "business", "ai-suggestion": "business", "knowledge-session": "business", "migration-batch": "business",
  "migration-row": "business",
  // F-033 CR-F033-01 part D: a session's proposals are of the class `business`.
  "session-proposal": "business",
  // F-022 CR-F022-11: the issue-to-interaction relation is class `business`.
  "issue-interaction": "business",
  // F-045 CR-F045-02: the five watch tables are class `business`.
  "watch-item": "business", "watch-item-issue": "business", "watch-decision": "business", "watch-receipt": "business", "watch-read-position": "business",
  "stakeholder-group": "configuration", role: "configuration", topic: "configuration", category: "configuration",
  setting: "configuration", "ai-field-mode": "configuration",
  // F-034 CR-03 (D-01 item 2): the two new reference tables are configuration.
  "interaction-type": "configuration", "rating-value": "configuration",
};

function storeTableOf(table: TableName): string {
  return loadTableSchema(table)["x-table"];
}

describe("T-ROLE-02 the role identifiers are those of role-identifiers.json (FR-033)", () => {
  it("fr_033 ROLE_IDS equals the contract's list, in order", () => {
    const contract = JSON.parse(readFileSync("specs/006-access-model/contracts/role-identifiers.json", "utf8")) as { roles: Array<{ id: string }> };
    expect([...ROLE_IDS]).toEqual(contract.roles.map((role) => role.id));
  });
});

describe("kindClassOf gives the class of data-model section 2 (FR-004)", () => {
  it.each(TABLE_NAMES)("fr_004 %s has its section 2 class", (table) => {
    expect(kindClassOf(storeTableOf(table))).toBe(EXPECTED_CLASS[table]);
  });

  it("fr_004 the access log is report and the held move is business", () => {
    expect(kindClassOf("srih_accesslogentry")).toBe("report");
    expect(kindClassOf("srih_incompletemove")).toBe("business");
  });

  it("fr_004 an unknown table has no class, so nothing is granted on it", () => {
    expect(kindClassOf("srih_unknowntable")).toBeUndefined();
  });
});

describe("R-13 receiptFor gives the receipt of data-model section 1 (FR-038)", () => {
  const receipts: Array<[RefusalReason, string | undefined]> = [
    ["no_role", "role"],
    ["settings_unusable", "role"],
    ["action_not_allowed", "action"],
    ["own_draft", "action"],
    ["scope_change_refused", "action"],
    ["self_grant_refused", "action"],
    ["out_of_scope", "scope"],
    ["below_clearance", "scope"],
    ["not_found", "scope"],
    ["hidden_field", "field"],
    ["log_not_writable", undefined],
  ];

  it("fr_038 covers all 11 refusal reasons", () => {
    expect(receipts).toHaveLength(11);
  });

  it.each(receipts)("fr_038 %s gives receipt %s", (reason, receipt) => {
    expect(receiptFor(reason)).toBe(receipt);
  });

  it("fr_038 out of scope, below clearance and not found give one receipt, so a refusal never shows that a record exists", () => {
    expect(new Set([receiptFor("out_of_scope"), receiptFor("below_clearance"), receiptFor("not_found")])).toEqual(new Set(["scope"]));
  });
});
