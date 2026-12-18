// F-023 T039 (TS-30; FR-024, NFR-UX-04, NFR-UX-09): each refusal of data-model section 5 shows its UI-06 words, which
// say what happened and what to do next. The screen sees only the problem's kind and field, so each case gives those.
import { describe, expect, it } from "vitest";
import { escalationOutcomeWords, riskSaveMessage, type RiskWriteDoor, type SaveSituation } from "./risk-messages";
import type { ProblemKind } from "../../shared/records/problem-messages";

interface Case { reason: string; door: RiskWriteDoor; kind: ProblemKind; field?: string; situation?: SaveSituation; words: string }

const CASES: readonly Case[] = [
  { reason: "owner_cannot_own", door: "createRisk", kind: "bad_request", field: "owner", words: "This person can't own this risk. The owner must be able to open the risk and update risks — an engager, an S&E lead or a data steward." },
  { reason: "escalation_not_allowed", door: "escalateRisk", kind: "not_allowed", words: "Only the risk owner or an S&E lead can escalate this risk or clear its escalation." },
  { reason: "escalation_not_allowed on clear", door: "clearRiskEscalation", kind: "not_allowed", words: "Only the risk owner or an S&E lead can escalate this risk or clear its escalation." },
  { reason: "closed_cannot_escalate", door: "escalateRisk", kind: "bad_request", field: "level", words: "This risk is closed, so it can't be escalated." },
  { reason: "escalated_cannot_close", door: "closeRisk", kind: "bad_request", field: "status", words: "This risk is escalated. Clear the escalation with a note first." },
  { reason: "escalated_cannot_archive", door: "archiveRisk", kind: "bad_request", field: "state", situation: { escalated: true }, words: "This risk is escalated. Clear the escalation with a note first." },
  { reason: "risk_archived", door: "archiveRisk", kind: "bad_request", field: "state", words: "This risk is archived, so it can't be changed." },
  { reason: "risk_archived on edit", door: "updateRisk", kind: "bad_request", field: "state", words: "This risk is archived, so it can't be changed." },
  { reason: "note_required", door: "clearRiskEscalation", kind: "bad_request", field: "note", words: "Add a note to say why the escalation is cleared." },
  { reason: "not_escalated", door: "clearRiskEscalation", kind: "bad_request", field: "escalated", words: "This risk is not escalated. Reload the page." },
  { reason: "retired_value category", door: "createRisk", kind: "bad_request", field: "category", words: "That category is no longer in use. Choose another." },
  { reason: "retired_value role", door: "addRiskPersonLink", kind: "bad_request", field: "role", words: "That role is no longer in use. Choose another." },
  { reason: "wrong_side_role", door: "addRiskPersonLink", kind: "bad_request", field: "role", situation: { wrongSide: "client" }, words: "That role doesn't fit this person. Choose a client role." },
  { reason: "record_not_found person", door: "addRiskPersonLink", kind: "bad_request", field: "person", words: "We can't find that record. Choose another." },
  { reason: "record_not_found record", door: "addRiskRelation", kind: "bad_request", field: "record", words: "We can't find that record. Choose another." },
  { reason: "already_related link", door: "addRiskPersonLink", kind: "bad_request", field: "link", words: "That is already linked to this risk. Choose another." },
  { reason: "already_related relation", door: "addRiskRelation", kind: "bad_request", field: "relation", words: "That is already linked to this risk. Choose another." },
  { reason: "not_on_this_risk", door: "endRiskPersonLink", kind: "not_found", words: "We can't find that record. It may have been removed, or the address may be wrong." },
  { reason: "matrix_invalid", door: "changeRiskMatrix", kind: "bad_request", field: "bands", words: "That setting could not be saved. Check the bands and try again." },
  { reason: "contact_not_hub_user", door: "changeEscalationContacts", kind: "bad_request", field: "contacts", words: "That setting could not be saved. Check the contacts and try again." },
  { reason: "likelihood out of range", door: "createRisk", kind: "bad_request", field: "likelihood", words: "Choose a likelihood from 1 to 5." },
  { reason: "empty title", door: "createRisk", kind: "bad_request", field: "title", words: "Enter a title." },
  { reason: "stale version", door: "updateRisk", kind: "conflict", words: "Someone changed this first. Nothing was changed." },
  { reason: "another refusal", door: "closeRisk", kind: "not_allowed", words: "You can't close this risk. Nothing was changed." },
  { reason: "store down", door: "updateRisk", kind: "unavailable", words: "The hub could not save this change. Nothing was changed. Try again." },
];

describe("TS-30 the risk screens' messages (FR-024)", () => {
  it.each(CASES.map((one) => [one.reason, one] as const))("fr_024 %s", (_reason, one) => {
    const message = riskSaveMessage({ kind: one.kind, field: one.field }, one.door, one.situation);
    expect(message.lines[0]).toBe(one.words);
  });

  it("fr_024 a stale version and a gone link offer to reload", () => {
    expect(riskSaveMessage({ kind: "conflict" }, "updateRisk").action).toBe("reload");
    expect(riskSaveMessage({ kind: "not_found" }, "endRiskRelation").action).toBe("reload");
  });

  it("fr_014 an escalation says how many people will be told, and never who", () => {
    const result = { changed: true, notified: 2, notNotifiedCount: 0, noContactsSet: false };
    expect(escalationOutcomeWords(result, "elt")).toBe("Escalated to ELT. 2 people will be told.");
    expect(escalationOutcomeWords({ ...result, notified: 1, notNotifiedCount: 2 }, "board"))
      .toBe("Escalated to Board. 1 person will be told. 2 contacts can't see this risk, so they won't be told.");
    expect(escalationOutcomeWords({ ...result, notified: 0, noContactsSet: true }, "board"))
      .toBe("Escalated to Board. No contact is set for Board yet, so nobody will be told. Ask your hub administrator to set one.");
    expect(escalationOutcomeWords({ ...result, changed: false, notified: 0 }, "elt")).toBe("This risk is already escalated to ELT. Nothing was changed.");
  });
});
