// F-015 T012 (FR-004, FR-018): the rows for the two limits that are larger than the Local pack, made in memory at test
// time and never written to a seed (FR-018 last paragraph, TS-06, TS-08):
//   - 101 records of one type (issue), each linked to one person in one role: the lens lists 100 of them and says there are more;
//   - 301 people of one organisation: the organisation page reads 300 and says its roll-up is incomplete.
// The parameters come from role-lens-plan.json, the same file the answer key writes its expected results from, so the
// counts are stated once. Every value is invented. Row numbers start at 50001, clear of every seeded row.
import { readFileSync } from "node:fs";
import { hubDaysBeforeT, hubRowId, makeHubRecordItem, recordOwnerFor, type RecordPerson } from "./hub-records";
import { ROLE_LENS_PLAN_PATH, type RoleLensPlan } from "./role-lens-items";
import type { PackItem } from "./types";

const FIRST_VOLUME_NUMBER = 50001;
const REGULATOR_ROLE_NUMBER = 3;
const DAYS_BEFORE_T = 9;

export type VolumeParameters = RoleLensPlan["volume"];

export const loadVolumeParameters = (): VolumeParameters => (JSON.parse(readFileSync(ROLE_LENS_PLAN_PATH, "utf8")) as RoleLensPlan).volume;

const placement = (users: readonly RecordPerson[]) => ({
  scope: "network", sensitivity: "general" as const, responsiblePersonId: recordOwnerFor("network", users).hubUserId, dateOffset: -DAYS_BEFORE_T,
});

/** The item ids of the records the key lists, in the order the volume makes them (`VOL-REC-001` and up). */
export const volumeRecordKey = (index: number) => `VOL-REC-${String(index + 1).padStart(3, "0")}`;
export const volumePersonKey = (index: number) => `VOL-PER-${String(index + 1).padStart(3, "0")}`;

export interface VolumeRecords { person: PackItem; records: PackItem[]; links: PackItem[]; items: PackItem[] }

/** One external person and `count` issues, each with one link to that person in the plan's role. */
export function makeVolumeRecords(users: readonly RecordPerson[], parameters: VolumeParameters = loadVolumeParameters()): VolumeRecords {
  const where = placement(users);
  const { count, person: label } = parameters.records;
  const person = makeHubRecordItem("person", FIRST_VOLUME_NUMBER, {
    firstname: "Volume", lastname: "Person", fullname: `Volume Person (${label})`, jobtitle: "Placeholder officer", emailaddress1: "volume.person@gov-sim.example",
    srih_persontype: "external", srih_personstatus: "active", srih_source: "synthetic pack", srih_verified: true, _srih_responsibleperson_value: where.responsiblePersonId,
  }, where, "general-personal");
  const records: PackItem[] = [];
  const links: PackItem[] = [];
  for (let index = 0; index < count; index += 1) {
    const number = FIRST_VOLUME_NUMBER + index;
    records.push(makeHubRecordItem("issue", number, {
      srih_title: `Volume issue ${index + 1}`, srih_issuetype: "issue", srih_status: "open", srih_description: "An invented issue made at test time for the 100-record cut.",
      _srih_responsibleperson_value: where.responsiblePersonId,
    }, where, "general"));
    links.push(makeHubRecordItem("link", number, {
      _srih_person_value: person.mockSeedForm.contactid, _srih_artefact_value: hubRowId("issue", number), srih_linktype: "mentioned",
      _srih_role_value: hubRowId("role", REGULATOR_ROLE_NUMBER), srih_rolesource: "user", srih_linkdate: hubDaysBeforeT(DAYS_BEFORE_T).slice(0, 10),
    }, where, "general"));
  }
  return { person, records, links, items: [person, ...records, ...links] };
}

export interface VolumePeople { organisation: PackItem; people: PackItem[]; items: PackItem[] }

/** One organisation and `count` external people who belong to it. */
export function makeVolumePeople(users: readonly RecordPerson[], parameters: VolumeParameters = loadVolumeParameters()): VolumePeople {
  const where = placement(users);
  const organisation = makeHubRecordItem("organisation", FIRST_VOLUME_NUMBER, {
    name: parameters.people.organisation, srih_source: "synthetic pack", srih_verified: true, _srih_responsibleperson_value: where.responsiblePersonId,
  }, where, "general");
  const people: PackItem[] = [];
  for (let index = 0; index < parameters.people.count; index += 1) {
    const number = FIRST_VOLUME_NUMBER + 1 + index;
    people.push(makeHubRecordItem("person", number, {
      firstname: "Volume", lastname: `Colleague${index + 1}`, fullname: `Volume Colleague${index + 1}`, jobtitle: "Placeholder officer",
      _parentcustomerid_value: organisation.mockSeedForm.accountid, emailaddress1: `volume.colleague${index + 1}@gov-sim.example`,
      srih_persontype: "external", srih_personstatus: "active", srih_source: "synthetic pack", srih_verified: true, _srih_responsibleperson_value: where.responsiblePersonId,
    }, where, "general-personal"));
  }
  return { organisation, people, items: [organisation, ...people] };
}
