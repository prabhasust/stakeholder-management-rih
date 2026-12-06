// The pack items the record screens framework is proved on (F-013 T008; FR-041, DEC-F013-08, research R-16,
// data-model section 10): two archived issues, one issue whose title looks like markup, one organisation whose name is
// at its maximum length, and the `records.listPageSize` setting row. Every text comes from the phrase banks or the
// invented-name list; the new organisation name is screened against the office-holder list (manifest decision 5).
// The generator appends these items after every other item, so no earlier answer-key position changes.
import { makeHubRecordItem, recordOwnerFor, referenceRowPlacement, STAKEHOLDER_GROUP_ID, type Placement, type RecordPerson } from "./hub-records";
import { PackCheckError, type PhraseBanks } from "./local-interactions";
import { matchAgainstList, type ScreeningResources } from "./name-screening";
import type { OfficeHolderEntry } from "./office-holder-list";
import type { PackItem } from "./types";

/** The `statecode` of an active and of an archived record (Web API contract). */
const ACTIVE_STATECODE = 0;
export const ARCHIVED_STATECODE = 1;
/** The canonical model's maximum length of an organisation name (Text200). */
export const ORGANISATION_NAME_MAX_LENGTH = 200;
/** DEC-F013-08: the list page size, a setting row the list door reads when a request gives no page size. */
export const LIST_PAGE_SIZE_SETTING = { key: "records.listPageSize", value: "25" } as const;
/**
 * A field of a proving table hidden from users without the column profile, added to `access.hiddenFields` (FR-041
 * "one user without the column profile for a masked field"; PR feedback 1 B7). Without it no proving list masks
 * anything, because every hidden field until now is an opinion field of other tables. Issue description is shown on
 * the record page in its own section, is never edited there, and is of class sensitive.
 */
export const FRAMEWORK_HIDDEN_FIELDS: readonly string[] = ["issue.description"];

// Row numbers kept clear of every range hub-records.ts uses (issues 1 to 26 and 1001 to 1101, organisations 1 to 6,
// settings 1 to 14: seven FS 5.4 settings and seven access settings).
const ARCHIVED_ISSUE_NUMBERS = [1201, 1202];
const MARKUP_ISSUE_NUMBER = 1203;
const LONG_NAME_ORGANISATION_NUMBER = 201;
const LIST_PAGE_SIZE_SETTING_NUMBER = 15;

/** The item ids this file adds, in the order the pack holds them. */
export const FRAMEWORK_ITEM_IDS: readonly string[] = [
  "PACK-ISS-1201", "PACK-ISS-1202", "PACK-ISS-1203", "PACK-ORG-201", "PACK-SET-015",
];

// The new records sit one day before T, like the newest records of the pack.
const DATE_OFFSET_DAYS = -1;
const ORGANISATION_NAME_PREFIX = "Synthetic Organisation";

export interface FrameworkItemInputs {
  /** The seeded hub users just derived from the identity seed; a record's responsible person is one of them. */
  people: readonly RecordPerson[];
  phrases: PhraseBanks;
  /** The office-holder list the build screens names against (the test list, or a supplied one). */
  list: readonly OfficeHolderEntry[];
  resources: ScreeningResources;
  /** Family names from data/synthetic/config/invented-names.json, in file order. */
  familyNames: readonly string[];
}

function retailGeneralPlacement(people: readonly RecordPerson[]): Placement {
  return { scope: "retail-facing", sensitivity: "general", responsiblePersonId: recordOwnerFor("retail-facing", people).hubUserId, dateOffset: DATE_OFFSET_DAYS };
}

/** An issue row with the given title; `statecode` 1 archives it. */
function issueItem(number: number, title: string, statecode: number, placement: Placement): PackItem {
  return makeHubRecordItem("issue", number, {
    srih_title: title, srih_issuetype: "issue", srih_status: statecode === ARCHIVED_STATECODE ? "closed" : "open",
    srih_stateofplay: "Synthetic state of play.", srih_description: "A synthetic issue for the record screens framework.",
    statecode, _srih_responsibleperson_value: placement.responsiblePersonId,
  }, placement, "sensitive");
}

/**
 * "Synthetic Organisation" followed by family names in list order, cut to exactly 200 characters.
 * Throws PackCheckError if the cut would leave a space at the end, or if the name matches the office-holder list
 * (the error names the check only, never the name or the list entry).
 */
export function maximumLengthOrganisationName(inputs: Pick<FrameworkItemInputs, "familyNames" | "list" | "resources">): string {
  const words = [ORGANISATION_NAME_PREFIX];
  for (const family of inputs.familyNames) {
    if (words.join(" ").length > ORGANISATION_NAME_MAX_LENGTH) break;
    words.push(family);
  }
  const name = words.join(" ").slice(0, ORGANISATION_NAME_MAX_LENGTH);
  if (name.length !== ORGANISATION_NAME_MAX_LENGTH || name !== name.trim()) throw new PackCheckError("framework-organisation-name-length");
  if (matchAgainstList(name, inputs.list, inputs.resources) !== null) throw new PackCheckError("framework-organisation-name-screening");
  return name;
}

/** The FR-041 additions, in the order of FRAMEWORK_ITEM_IDS. The same inputs always give the same items. */
export function createFrameworkItems(inputs: FrameworkItemInputs): PackItem[] {
  const placement = retailGeneralPlacement(inputs.people);
  // Background subjects carry no storyline, so reusing them adds no new claim to the pack.
  const [firstSubject, secondSubject, thirdSubject] = inputs.phrases.subjects.background;
  const networkOwner = recordOwnerFor("network", inputs.people);
  const networkPlacement: Placement = { scope: "network", sensitivity: "general", responsiblePersonId: networkOwner.hubUserId, dateOffset: DATE_OFFSET_DAYS };
  return [
    // Archived rows are left out of a default list, so in the retail-facing scope they do not change F-006's bulk read
    // of exactly 101 retail-facing issues.
    issueItem(ARCHIVED_ISSUE_NUMBERS[0], firstSubject, ARCHIVED_STATECODE, placement),
    issueItem(ARCHIVED_ISSUE_NUMBERS[1], secondSubject, ARCHIVED_STATECODE, placement),
    // A title that looks like markup, so the screens are seen to show it as text (FR-041). It is active, so it sits in
    // the network scope to leave that retail-facing bulk read unchanged.
    issueItem(MARKUP_ISSUE_NUMBER, `<b>${thirdSubject}</b> & "quotes"`, ACTIVE_STATECODE, networkPlacement),
    makeHubRecordItem("organisation", LONG_NAME_ORGANISATION_NUMBER, {
      name: maximumLengthOrganisationName(inputs), _srih_group_value: STAKEHOLDER_GROUP_ID, srih_organisationtype: "agency",
      srih_status: "active", srih_nextreviewdate: "2027-06-01", _srih_responsibleperson_value: networkOwner.hubUserId,
    }, networkPlacement, "general"),
    makeHubRecordItem("setting", LIST_PAGE_SIZE_SETTING_NUMBER, {
      srih_key: LIST_PAGE_SIZE_SETTING.key, srih_value: LIST_PAGE_SIZE_SETTING.value,
      srih_description: "Records shown on one page of a list when the request gives no page size (DEC-F013-08)",
    }, referenceRowPlacement(inputs.people, LIST_PAGE_SIZE_SETTING_NUMBER), "general"),
  ];
}
