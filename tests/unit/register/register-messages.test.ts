// F-014 T018 (TS-30; FR-027, NFR-002, NFR-UX-09): each register refusal gives its UI-07 words
// (contracts/register-screens-ui.md). The words are copied here from the contract, not read from the module, so a
// change to either shows. A refusal is told apart by its problem type, its field and the door, never by its title;
// anything with no register words of its own gets F-013's save message.
import { describe, expect, it } from "vitest";
import { REGISTER_WORDS, registerSaveMessage } from "../../../apps/web/src/features/register/register-messages";
import { problemMessage } from "../../../apps/web/src/shared/records/problem-messages";

const UI_07 = {
  directoryOwned: "People from the directory are kept up to date automatically. You can't change them here.",
  primaryOwnerByScopeOnly: "Only an S&E lead or a data steward can change the primary owner.",
  ownerCannotOpen: "This person can't open this record, so they can't be an owner.",
  primaryOwnerRequired: "Choose the new primary owner first. A record always keeps one.",
  ownAncestor: "An organisation can't sit under itself or one of its own units.",
};

const wordsOf = (message: { lines: readonly string[] }) => message.lines.join(" ");

describe("TS-30 the register's own refusal words (UI-07)", () => {
  it("fr_027 an internal person changed or archived: the directory words", () => {
    for (const door of ["updatePerson", "archiveStakeholder"] as const) {
      expect(wordsOf(registerSaveMessage({ kind: "not_allowed" }, door, { internalPerson: true })), door).toBe(UI_07.directoryOwned);
    }
  });

  it("fr_027 a primary owner change, or another user named at create, without the grant", () => {
    expect(wordsOf(registerSaveMessage({ kind: "not_allowed" }, "changePrimaryOwner"))).toBe(UI_07.primaryOwnerByScopeOnly);
    for (const door of ["createPerson", "createOrganisation"] as const) {
      expect(wordsOf(registerSaveMessage({ kind: "not_allowed" }, door, { namesAnotherOwner: true })), door).toBe(UI_07.primaryOwnerByScopeOnly);
    }
  });

  it("fr_027 an organisation or parent unknown or not open: one message for both, naming the field", () => {
    expect(wordsOf(registerSaveMessage({ kind: "bad_request", field: "organisation" }, "createPerson"))).toBe("Organisation can't be found. Choose another.");
    expect(wordsOf(registerSaveMessage({ kind: "bad_request", field: "organisation" }, "updatePerson"))).toBe("Organisation can't be found. Choose another.");
    expect(wordsOf(registerSaveMessage({ kind: "bad_request", field: "parentOrganisation" }, "createOrganisation"))).toBe("Parent organisation can't be found. Choose another.");
  });

  it("fr_027 an owner who can't open the record, and ending the primary without naming another", () => {
    expect(wordsOf(registerSaveMessage({ kind: "bad_request", field: "owner" }, "changePrimaryOwner"))).toBe(UI_07.ownerCannotOpen);
    expect(wordsOf(registerSaveMessage({ kind: "bad_request", field: "owner" }, "addSecondaryOwner"))).toBe(UI_07.ownerCannotOpen);
    expect(wordsOf(registerSaveMessage({ kind: "bad_request", field: "owner" }, "endSecondaryOwner", { endsPrimaryOwner: true }))).toBe(UI_07.primaryOwnerRequired);
  });

  it("fr_027 a move under itself", () => {
    expect(wordsOf(registerSaveMessage({ kind: "bad_request", field: "parentOrganisation" }, "updateOrganisation", { underOwnUnit: true }))).toBe(UI_07.ownAncestor);
  });

  it("fr_027 a retired value, naming the field", () => {
    expect(wordsOf(registerSaveMessage({ kind: "bad_request", field: "group" }, "createOrganisation"))).toBe("Stakeholder group is no longer in use. Choose another.");
    expect(wordsOf(registerSaveMessage({ kind: "bad_request", field: "organisationType" }, "updateOrganisation"))).toBe("Organisation type is no longer in use. Choose another.");
    expect(wordsOf(registerSaveMessage({ kind: "bad_request", field: "organisationStatus" }, "updateOrganisation"))).toBe("Organisation status is no longer in use. Choose another.");
  });

  it("fr_027 a conflict, a busy store and a store that is down get F-013's save messages", () => {
    for (const kind of ["conflict", "throttled", "unavailable", "outcome_unknown"] as const) {
      expect(registerSaveMessage({ kind }, "updatePerson"), kind).toEqual(problemMessage(kind, "save"));
    }
    // The conflict message offers Reload (FR-026).
    expect(registerSaveMessage({ kind: "conflict" }, "updatePerson").action).toBe("reload");
  });

  it("fr_027 a refusal the screen cannot place reveals nothing more than F-013's not-allowed save message", () => {
    // An external person's update refused: no directory words, since the screen did not send an internal person.
    expect(registerSaveMessage({ kind: "not_allowed" }, "updatePerson")).toEqual(problemMessage("not_allowed", "save"));
    // Naming oneself at create and being refused is a plain not-allowed, not the owner words.
    expect(registerSaveMessage({ kind: "not_allowed" }, "createPerson")).toEqual(problemMessage("not_allowed", "save"));
  });

  it("nfr_002 the duplicate and archive words are the contract's", () => {
    expect(REGISTER_WORDS.duplicateCheckUnavailable).toBe("The hub could not check for duplicates. You can still save.");
    expect(REGISTER_WORDS.archiveConfirm).toBe("Archive this record? It will be hidden from lists. Its history, links and owners are kept.");
    expect(REGISTER_WORDS.noPrimaryOwner).toBe("No primary owner");
  });
});
