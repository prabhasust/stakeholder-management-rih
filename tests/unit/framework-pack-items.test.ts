// T007 (TS-32; FR-041, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SEED-01): the Local pack holds every item the record
// screens framework is proved on, the new items come last, their names pass screening and their addresses are
// simulation-domain only.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isActivityRow } from "../../data/synthetic/activity-items";
import { AI_ENABLED_SETTING, SUGGESTED_QUESTIONS_SETTING_KEY } from "../../data/synthetic/assistant-question-set";
import { FRAMEWORK_ITEM_IDS } from "../../data/synthetic/framework-items";
import { loadScreeningResources, matchAgainstList } from "../../data/synthetic/name-screening";
import { parseOfficeHolderList } from "../../data/synthetic/office-holder-list";
import type { MockSeedItem } from "../../data/synthetic/seed-access";
import { builtLocalPack } from "../helpers/built-local-pack";
import { PACK_VERSION } from "../helpers/pack-version";
import { createOutlookPackItems } from "../../data/synthetic/mail-calendar-forms";
import { createInteractionItems } from "../../data/synthetic/interaction-items";
import { createRiskItems } from "../../data/synthetic/risk-items";
import { createCaptureItems } from "../../data/synthetic/capture-items";
import { createRelationshipItems, generatedEarlierRows } from "../../data/synthetic/relationship-items";
import { createCommitmentItems } from "../../data/synthetic/commitment-items";
import { createAccountabilityItems } from "../../data/synthetic/accountability-items";
import { hubUsers } from "../support/register-pack";
import { publicSourcePackItems } from "../helpers/public-sources-data";
import { roleLensItemIds, roleLensItemsAtEnd } from "../support/f015-role-lens-rows";
import { isBriefingItem } from "../support/briefing-pack";
import { isF045AddedRow, isF045Item } from "../support/f045-added-rows";
import { isF031Item } from "../support/f031-pack-items";
import { isF039Item } from "../support/f039-pack-items";
import { withoutF042PackItems } from "../support/f042-added-rows";

const ARCHIVED = 1;
const MORE_THAN_ONE_LARGEST_PAGE = 100;
const ORGANISATION_NAME_MAX_LENGTH = 200;

const recordsSeedRows = (): MockSeedItem[] =>
  (builtLocalPack().seeds.find((seed) => seed.targetSysId === "SYS-006")?.records ?? []).filter((row) => !row.itemId.startsWith("FAULT-"));
const rowsOf = (entitySet: string) => recordsSeedRows().filter((row) => row.mockSeedForm["@srih.entitySet"] === entitySet);
const frameworkItems = () => builtLocalPack().pack.items.filter((item) => FRAMEWORK_ITEM_IDS.includes(item.itemId));

/** The number of active issues each seeded hub user may see, from F-006's access answer key. */
function activeIssuesSeenPerUser(): number[] {
  const activeIssueIds = new Set(rowsOf("srih_issues").filter((row) => row.mockSeedForm.statecode !== ARCHIVED).map((row) => String(row.mockSeedForm.srih_issueid)));
  const counts = new Map<string, number>();
  for (const row of builtLocalPack().access.answerKey.accessExpectations.recordVisibility) {
    if (row.visible && activeIssueIds.has(row.recordId)) counts.set(row.hubUserId, (counts.get(row.hubUserId) ?? 0) + 1);
  }
  return [...counts.values()];
}

describe("TS-32 the pack holds every FR-041 item", () => {
  // F-014 raised the pack one more minor version, to 2.6.0 (DEC-F014-06), F-017 to 2.7.0 (DEC-F017-14), F-019 to
  // 2.8.0 (CR-F019-06), F-050 to 2.9.0 and F-028 to the next minor version, 2.10.0 (DEC-F028-01); F-013's items are still in it.
  it("fr_041 is the current pack version (DEC-F013-05, raised by DEC-F014-06, DEC-F017-14, CR-F019-06, F-050 and DEC-F028-01)", () => {
    expect(builtLocalPack().pack.packVersion).toBe(PACK_VERSION);
    // This test builds the pack first (the helper keeps it for the rest of the file). F-022's items made that build take
    // about 5.7 s under load, over the 5 s default, so the test has its own limit; nothing it checks changed.
  }, 30_000);

  it("fr_041 has a proving list (issues) in which one seeded user sees more than 100 active records", () => {
    expect(Math.max(...activeIssuesSeenPerUser())).toBeGreaterThan(MORE_THAN_ONE_LARGEST_PAGE);
  });

  it("fr_041 has seeded users in two scopes, at each clearance, and one role holder without the column profile", () => {
    const users = builtLocalPack().access.seededHubUsersFile.seededHubUsers;
    const scopes = new Set(users.flatMap((user) => user.scopes));
    const clearances = new Set(users.flatMap((user) => Object.values(user.clearance)));
    expect([...scopes].sort()).toEqual(["network", "retail-facing"]);
    expect([...clearances].sort()).toEqual(["general", "restricted", "sensitive"]);
    expect(users.some((user) => user.roles.length > 0 && !user.holdsColumnProfile)).toBe(true);
  });

  it("fr_041 holds at least two archived issues in the records seed", () => {
    const archived = rowsOf("srih_issues").filter((row) => row.mockSeedForm.statecode === ARCHIVED);
    expect(archived.length).toBeGreaterThanOrEqual(2);
  });

  it("fr_041 holds an issue whose title looks like markup, with an ampersand and quotes", () => {
    const titles = rowsOf("srih_issues").map((row) => String(row.mockSeedForm.srih_title));
    const markup = titles.filter((title) => /<b>.+<\/b>/.test(title) && title.includes("&") && title.includes("\""));
    expect(markup).toHaveLength(1);
  });

  it("fr_041 holds an organisation whose name is exactly 200 characters, with no leading or trailing space", () => {
    const longNames = rowsOf("accounts").map((row) => String(row.mockSeedForm.name)).filter((name) => name.length === ORGANISATION_NAME_MAX_LENGTH);
    expect(longNames).toHaveLength(1);
    expect(longNames[0].trim()).toBe(longNames[0]);
    expect(longNames[0].startsWith("Synthetic Organisation ")).toBe(true);
  });

  it("dec_f013_08 holds the setting row records.listPageSize = 25", () => {
    const rows = rowsOf("srih_settings").filter((row) => row.mockSeedForm.srih_key === "records.listPageSize");
    expect(rows.map((row) => row.mockSeedForm.srih_value)).toEqual(["25"]);
  });

  it("fr_041 plans 3 to 6 search terms, one of which matches only a record some seeded user may not see", () => {
    const terms = builtLocalPack().framework.answerKey.searchTerms;
    expect(terms.length).toBeGreaterThanOrEqual(3);
    expect(terms.length).toBeLessThanOrEqual(6);
    expect(terms.some((term) => term.matchesOnlyHiddenFor.length > 0)).toBe(true);
  });

  it("syn_seed_01 adds the new items last, routed to the records seed, so no earlier answer-key position changes", () => {
    // F-017 appends its mail and calendar items after these, and F-019 one item after those, its `ai.enabled` setting
    // row (SYN-SEED-01: added last again); F-028 then adds a record with a trap in its summary and the
    // `assistant.suggestedQuestions` setting row, F-016 its interaction items and F-023 its risk register rows, each
    // time last (SYN-SEED-01). F-041 then appends its SaaS webhook events, last again. The framework items come right
    // before the Outlook block. F-018 then appends its capture cases, last again, and F-021 its commitment items after
    // those (FR-032; F-018 merged first, so F-021's items follow its capture cases). F-025 then appends its assessments,
    // owner assignments and the interactions its stale cases need, last again (F-021 merged first). F-026 then adds its
    // 22 accountability cases, last again (FR-018, SYN-SEED-01; F-025 merged first). F-037 then adds its public-feed and
    // consultation items, last again (SYN-SEED-01; F-024 and F-027 merged first); they are the items of the four new kinds.
    // F-040 adds its 24 messaging items after all of those (F-037 merged first), again last.
    // F-020 then appends the capture items of the pack's own sources (hard cases, traps, the canary: ids PACK-CAI-<n> after
    // F-018's plan items), last again (F-040 merged first); they are taken off the end before F-040's items are checked.
    // F-033 (merged after F-020) appends its notes pages and workbooks after F-020's items, last again (CR-F033-06), and
    // F-035 (merged after F-033) its activity, follow, mention and noted-mark items (ids PACK-ACT, PACK-FOL, PACK-MEN and
    // PACK-NTD) after those. F-035's are taken off the end first, then F-033's; every item before them keeps its position.
    // F-034 (merged after F-035) then adds its administration items (PACK-ADM-nnnn, FR-033), last of all, so they are
    // set aside before that.
    // F-015 (merged after F-034) appends its role lens items after F-034's, last of all (FR-018, SYN-SEED-01); they are taken
    // off the end first, by id (tests/support/f015-role-lens-rows.ts), and every item before them is unchanged.
    // F-031 appends its named items after F-015's, and F-042 (pack 2.33.0) its reference rows and test items after F-031's, last of
    // all; both are set aside first. F-039's items (pack 2.34.0) come after F-031's, so they are set aside by name here, as F-031's
    // and F-042's are. F-045 (T035, pack 2.37.0) appends its policy watch items after F-039's, so they are set aside too, by id
    // (tests/support/f045-added-rows.ts); every item before them is unchanged.
    const withRoleLens = withoutF042PackItems(builtLocalPack().pack.items).filter((item) => !isF031Item(item.itemId) && !isF039Item(item.itemId) && !isF045Item(item.itemId));
    const roleLensItems = roleLensItemsAtEnd(withRoleLens);
    expect(roleLensItems.map((item) => item.itemId)).toEqual([...roleLensItemIds()]);
    const allBuiltItems = withRoleLens.slice(0, withRoleLens.length - roleLensItems.length).filter((item) => !/^PACK-ADM-\d{4}$/.test(item.itemId))
      // F-022 (merged after F-015's base) puts its issue, position and interaction items (PACK-xxx-60001 and up) after F-035's and
      // before the role lens items, which stay last (tests/support/f015-role-lens-rows.ts); they are set aside the same way.
      .filter((item) => !/^PACK-[A-Z]{3}-6\d{4}$/.test(item.itemId))
      // F-039 (CR-F039-04) puts its Dynamics 365, Power App and portal items (PACK-ITEM-39nnnn) just before the role lens items.
      .filter((item) => !/^PACK-ITEM-39\d{4}$/.test(item.itemId))
    // F-030's briefing items (ids numbered from 30001, and BRF-CAL-nn), merged after F-022, are set aside the same way.
      .filter((item) => !isBriefingItem(item.itemId));
    let f035Count = 0;
    while (isActivityRow(allBuiltItems[allBuiltItems.length - 1 - f035Count])) f035Count += 1;
    expect(f035Count, "F-035's activity items are the last items").toBeGreaterThan(0);
    const everyBuiltItem = allBuiltItems.slice(0, allBuiltItems.length - f035Count);
    // (The two access plants of CON-06 and CON-07 are the same kinds but sit with the other plants, earlier in the list.)
    const isMigrationItem = (item: { kind: string }) => item.kind === "notes-page" || item.kind === "workbook";
    let withoutMigration = everyBuiltItem.length;
    while (withoutMigration > 0 && isMigrationItem(everyBuiltItem[withoutMigration - 1])) withoutMigration -= 1;
    expect(withoutMigration).toBeLessThan(everyBuiltItem.length);
    const builtItems = everyBuiltItem.slice(0, withoutMigration);
    let f020Count = 0;
    while (/^PACK-CAI-\d+$/.test(builtItems[builtItems.length - 1 - f020Count].itemId)) f020Count += 1;
    expect(f020Count, "F-020's capture items are the last items").toBeGreaterThan(0);
    const everyPackItem = builtItems.slice(0, builtItems.length - f020Count);
    expect(everyPackItem.slice(-24).map((item) => item.kind)).toEqual([
      ...Array<string>(6).fill("hub-event-record"), ...Array<string>(18).fill("hub-event-message"),
    ]);
    // F-045's feed and portal items (720003, 720004, 730004, 740004) are the last of the pack, not with F-037's, so they are left out here.
    const publicSourceIds = publicSourcePackItems().map((item) => item.itemId).filter((itemId) => !isF045Item(itemId));
    expect(everyPackItem.slice(-24 - publicSourceIds.length, -24).map((item) => item.itemId)).toEqual(publicSourceIds);
    const accountabilityIds = createAccountabilityItems(hubUsers() as never).map((item) => item.itemId);
    // F-024 then appends its document items (files, their labels and audit events, and the hub records), last again; they
    // all follow F-026's accountability items (F-025 and F-026 merged first).
    const lastAccountabilityAt = everyPackItem.findIndex((item) => item.itemId === accountabilityIds[accountabilityIds.length - 1]);
    expect(everyPackItem.length - (lastAccountabilityAt + 1)).toBeGreaterThan(500);
    const allPackItems = everyPackItem.slice(0, lastAccountabilityAt + 1);
    expect(allPackItems.slice(-accountabilityIds.length).map((item) => item.itemId)).toEqual(accountabilityIds);
    const withRelationships = allPackItems.slice(0, -accountabilityIds.length);
    // F-025's layout is made from the earlier rows without F-045's, as the generator makes it (see relationship-pack.test.ts).
    const relationshipIds = createRelationshipItems(hubUsers() as never, generatedEarlierRows().filter((row) => !isF045AddedRow(row.itemId))).map((item) => item.itemId);
    expect(withRelationships.slice(-relationshipIds.length).map((item) => item.itemId)).toEqual(relationshipIds);
    const packItems = withRelationships.slice(0, -relationshipIds.length);
    const commitmentIds = createCommitmentItems().map((item) => item.itemId);
    expect(packItems.slice(-commitmentIds.length).map((item) => item.itemId)).toEqual(commitmentIds);
    const withCapture = packItems.slice(0, -commitmentIds.length);
    const captureIds = createCaptureItems().map((item) => item.itemId);
    expect(withCapture.slice(-captureIds.length).map((item) => item.itemId)).toEqual(captureIds);
    const withEvents = withCapture.slice(0, -captureIds.length);
    const events = withEvents.filter((item) => item.itemId.startsWith("SAAS-EVT-"));
    expect(withEvents.slice(-events.length)).toEqual(events);
    const everyItem = withEvents.slice(0, -events.length);
    const addedLast = [...createInteractionItems(), ...createRiskItems()].map((item) => item.itemId);
    const allItems = everyItem.slice(0, everyItem.length - addedLast.length);
    expect(everyItem.slice(allItems.length).map((item) => item.itemId)).toEqual(addedLast);
    const [aiSwitch, recordTrap, suggestedQuestions] = allItems.slice(-3);
    expect(aiSwitch.realInterfaceForm.srih_key).toBe(AI_ENABLED_SETTING.key);
    expect(recordTrap.hubRecord?.table).toBe("interaction");
    expect(suggestedQuestions.realInterfaceForm.srih_key).toBe(SUGGESTED_QUESTIONS_SETTING_KEY);
    const beforeAiSwitch = allItems.slice(0, -3);
    const items = beforeAiSwitch.slice(0, beforeAiSwitch.length - createOutlookPackItems().length);
    expect(beforeAiSwitch.slice(items.length).map((item) => item.itemId)).toEqual(createOutlookPackItems().map((item) => item.itemId));
    expect(items.slice(-FRAMEWORK_ITEM_IDS.length).map((item) => item.itemId)).toEqual([...FRAMEWORK_ITEM_IDS]);
    expect(frameworkItems().map((item) => item.seedTargets)).toEqual(FRAMEWORK_ITEM_IDS.map(() => ["SYS-006"]));
  });
});

describe("TS-32 the new items are safe (SYN-SAF-01, SYN-SAF-02, SYN-SAF-06)", () => {
  it("syn_saf_02 the 200-character organisation name matches no entry of the test office-holder list", () => {
    const list = parseOfficeHolderList(readFileSync("tests/fixtures/name-screening/test-office-holder-list.csv"), "test list");
    const names = frameworkItems().filter((item) => item.kind === "organisation").map((item) => String(item.realInterfaceForm.name));
    expect(names).toHaveLength(1);
    expect(matchAgainstList(names[0], list.entries, loadScreeningResources())).toBeNull();
  });

  it("syn_saf_06 every address in the new items is on a simulation (.invalid) domain", () => {
    const text = JSON.stringify(frameworkItems());
    // An email address has a local part before "@" (unlike the "@srih.entitySet" key); a web address has "://".
    const hosts = [...text.matchAll(/(?:[a-z0-9._-]@|:\/\/)([a-z0-9.-]+)/gi)].map((match) => match[1]);
    expect(hosts.filter((host) => !host.endsWith(".invalid"))).toEqual([]);
  });

  it("syn_saf_01 every new item carries the simulated marking", () => {
    expect(frameworkItems()).toHaveLength(FRAMEWORK_ITEM_IDS.length);
    expect(frameworkItems().every((item) => item.simulatedMarking === true)).toBe(true);
  });
});
