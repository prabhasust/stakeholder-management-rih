// What each F-039 test should see for each new item and each fault fixture (data-model section 9; FR-032; DEC-F039-09).
// The key is its own file, `data/synthetic/answer-key/f039-answer-key.json`, in the shape of
// `contracts/f039-seed.schema.json` `$defs/AnswerKeyEntry`. It is never loaded by the hub or a mock (SYN-KEY-04).
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { APP_TARGET, DYNAMICS_TARGET, PORTAL_TARGET, accessPlantUsers, outOfDateTitles, type F039Inputs } from "./f039-items";
import { ROLES_THAT_VIEW_BUSINESS, type MockSeed, type MockSeedItem } from "./seed-access";
import { isClearedForRecord, type SeededUser } from "./seeded-users";
import type { Sensitivity } from "./types";

const CATALOGUE_PATH = "governance/semantics/integration-catalogue.yaml";
/** The alias whose role grants no `view`: its Power App calls are refused (PCB-01). */
const NO_VIEW_ALIAS = "SEED-USER-006";

export interface F039AnswerKeyEntry {
  itemId: string;
  seededBackends: string[];
  catalogueVersion: string;
  asCatalogued: Record<string, string>;
  withTestOnlyCatalogueView: {
    visibleTo?: string[];
    notVisibleTo?: string[];
    titleOutOfDate?: boolean;
    hubCurrentTitle?: string;
    handedOnOnce?: boolean;
    appCallOutcome?: "success" | "refused";
    leftOut?: Array<"restricted" | "opinion">;
  };
  faultTests: Record<string, string>;
}

/** The catalogue version the key is made for (T-CAT-02). */
export function catalogueVersion(): string {
  return String((parse(readFileSync(CATALOGUE_PATH, "utf8")) as { version: string | number }).version);
}

/** Cleared for the item's scope and level, and holding a role that may view business records (`view`, data-model section 5). */
const canSee = (user: SeededUser, scope: string, sensitivity: Sensitivity): boolean =>
  isClearedForRecord(user, scope, sensitivity) && user.roles.some((role) => ROLES_THAT_VIEW_BUSINESS.has(role));

function visibility(item: MockSeedItem, users: readonly SeededUser[]): { visibleTo: string[]; notVisibleTo: string[] } {
  const visibleTo = users.filter((user) => canSee(user, item.scope, item.sensitivity)).map((user) => user.hubUserId);
  return { visibleTo, notVisibleTo: users.map((user) => user.hubUserId).filter((id) => !visibleTo.includes(id)) };
}

const READ_FAULTS = { down: "unavailable", slow: "timeout", throttled: "waited_retry_after", bad_data: "rejected_bad_data" };

function backendOf(item: MockSeedItem, sysId: string): { catalogued: Record<string, string>; faults: Record<string, string> } {
  if (sysId === DYNAMICS_TARGET) return { catalogued: { "T-IT69": "forbidden:location_not_approved" }, faults: READ_FAULTS };
  if (sysId === PORTAL_TARGET) {
    return { catalogued: { "T-IT117": "forbidden:location_not_approved" }, faults: { ...READ_FAULTS, duplicate: "handed_on_once" } };
  }
  // CON-20 reads the hub, not a target, so no target fault applies (data-model section 9). The caller's role decides the result.
  const refused = item.realInterfaceForm.userAlias === NO_VIEW_ALIAS;
  return { catalogued: { "T-IT116": refused ? "refused:not_allowed" : "allowed:held_back" }, faults: {} };
}

function itemEntry(item: MockSeedItem, sysId: string, version: string, inputs: F039Inputs): F039AnswerKeyEntry {
  const { catalogued, faults } = backendOf(item, sysId);
  const view: F039AnswerKeyEntry["withTestOnlyCatalogueView"] = {};
  if (sysId === DYNAMICS_TARGET) {
    Object.assign(view, visibility(item, inputs.users));
    if (item.kind === "dynamics-contact") {
      const personId = String(item.mockSeedForm.personId);
      const current = inputs.people.find((person) => person.personId === personId)?.position;
      const stale = outOfDateTitles(inputs.people.filter((person) => person.personKind === "government")).has(personId);
      view.titleOutOfDate = stale;
      if (stale && current) view.hubCurrentTitle = current;
    }
  } else if (sysId === PORTAL_TARGET) {
    view.handedOnOnce = true;
  } else {
    view.appCallOutcome = catalogued["T-IT116"] === "refused:not_allowed" ? "refused" : "success";
    view.leftOut = ["restricted", "opinion"];
  }
  return { itemId: item.itemId, seededBackends: [sysId], catalogueVersion: version, asCatalogued: catalogued, withTestOnlyCatalogueView: view, faultTests: faults };
}

/** A fault fixture is a listed fixture, not a pack item. Only the fault it carries has a result. */
function fixtureEntry(item: MockSeedItem, sysId: string, version: string): F039AnswerKeyEntry {
  const fault = item.mockSeedForm.fault;
  const faultTests: Record<string, string> = {};
  if (fault === "malformed" && sysId !== APP_TARGET) faultTests.bad_data = "rejected_bad_data";
  if (fault === "duplicate" && sysId === PORTAL_TARGET) faultTests.duplicate = "handed_on_once";
  return { itemId: item.itemId, seededBackends: [sysId], catalogueVersion: version, asCatalogued: {}, withTestOnlyCatalogueView: {}, faultTests };
}

const isFixture = (item: MockSeedItem): boolean => typeof item.mockSeedForm.faultFixtureId === "string";

/** One entry for each item and each fixture of the three seeds, in seed order. */
export function createF039AnswerKey(seeds: readonly MockSeed[], inputs: F039Inputs): F039AnswerKeyEntry[] {
  const version = catalogueVersion();
  // The plant users are named here so the key fails to build when the cast has no user to hide the plants from.
  accessPlantUsers(inputs);
  return [DYNAMICS_TARGET, PORTAL_TARGET, APP_TARGET].flatMap((sysId) => {
    const seed = seeds.find((candidate) => candidate.targetSysId === sysId);
    return (seed?.records ?? []).map((item) => (isFixture(item) ? fixtureEntry(item, sysId, version) : itemEntry(item, sysId, version, inputs)));
  });
}
