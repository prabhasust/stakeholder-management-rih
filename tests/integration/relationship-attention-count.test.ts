// F-025 T020 (TS-36; FR-025, SC-008, SYN 9.4; DEC-F025-10): the stakeholders who need attention at T in the Local pack,
// under the default thresholds, for the S&E Lead who holds both scopes. SYN 9.4 asks for exactly 4: ASM-ATRISK,
// ASM-STALE-61, ASM-STALE-74 and ASM-DRAFT-ONLY. A stakeholder needs attention when the latest assessment's status is
// one of the attention statuses (default: at-risk), or when it was last contacted more than the stale days ago (default:
// 60; never contacted is not flagged; a draft interaction does not count). The count is worked out here from the pack's
// own rows, not from the hub's code, so a defect in the hub cannot hide a defect in the pack.
//
// This test was first run against the pack as it was, before any generator change, to measure how many earlier items
// already make stakeholders stale (the result is in implementation-notes.md). It must say 4 once T026 has built the cases.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadRecordsSeed, type SeedRecord } from "../support/records-fixtures";

const T = Date.parse("2026-12-01T00:00:00.000Z");
const DAY = 24 * 60 * 60 * 1000;
const DEFAULT_STALE_DAYS = 60;
const DEFAULT_ATTENTION_STATUSES = ["at-risk"];
/** The ids the plan names for the four, once the generator has built them (T023 to T026). */
const EXPECTED_COUNT = 4;

/**
 * ASSUMPTION (DEC-F025-10, option (a), the recommended one): the count is over F-025's own stakeholders, the ones the case
 * plan (T023) names. Earlier items already leave 12 stakeholders stale in the pack as it was, so the whole-pack number is
 * not 4; the answer key records that whole-pack number (T024). The plan file lists each case as `{ id, stakeholder }`.
 */
const PLAN_PATH = "data/synthetic/config/relationship-plan.json";
function f025Stakeholders(): Set<string> {
  if (!existsSync(PLAN_PATH)) return new Set();
  const plan = JSON.parse(readFileSync(PLAN_PATH, "utf8")) as { cases?: { stakeholder?: string }[] };
  return new Set((plan.cases ?? []).flatMap((one) => (one.stakeholder ? [one.stakeholder] : [])));
}

const rowsOf =(entitySet: string): SeedRecord[] => loadRecordsSeed().records.filter((record) => record.mockSeedForm["@srih.entitySet"] === entitySet);
const form = (record: SeedRecord) => record.mockSeedForm as Record<string, unknown>;

interface Flagged { id: string; kind: "person" | "organisation"; reasons: string[] }

/** Every stakeholder who needs attention at T under the defaults, with the reasons. Active records only. */
function needingAttention(): Flagged[] {
  const confirmedAt = new Map<string, number>();
  for (const interaction of rowsOf("srih_interactions")) {
    const row = form(interaction);
    if (row.srih_status === "confirmed" && row.statecode === 0) confirmedAt.set(String(row.srih_interactionid), Date.parse(String(row.srih_occurredat)));
  }
  const lastContact = new Map<string, number>();
  for (const link of rowsOf("srih_links")) {
    const row = form(link);
    const when = confirmedAt.get(String(row._srih_artefact_value));
    if (row.statecode !== 0 || when === undefined) continue;
    const person = String(row._srih_person_value);
    lastContact.set(person, Math.max(lastContact.get(person) ?? -Infinity, when));
  }
  const people = rowsOf("contacts").map(form).filter((row) => row.srih_persontype === "external" && row.statecode === 0);
  const organisations = rowsOf("accounts").map(form).filter((row) => row.statecode === 0);

  // An organisation's last contact is the latest of its people (FR-014).
  const organisationContact = new Map<string, number>();
  for (const person of people) {
    const when = lastContact.get(String(person.contactid));
    const organisation = String(person._parentcustomerid_value ?? "");
    if (when !== undefined && organisation) organisationContact.set(organisation, Math.max(organisationContact.get(organisation) ?? -Infinity, when));
  }

  const latestStatus = new Map<string, { on: number; status: string }>();
  for (const assessment of rowsOf("srih_assessments")) {
    const row = form(assessment);
    const stakeholder = String(row._srih_stakeholder_value);
    const on = Date.parse(String(row.srih_assessedon));
    if (on > (latestStatus.get(stakeholder)?.on ?? -Infinity)) latestStatus.set(stakeholder, { on, status: String(row.srih_statusrating) });
  }

  const flag = (id: string, kind: Flagged["kind"], contact: number | undefined): Flagged | undefined => {
    const reasons: string[] = [];
    const status = latestStatus.get(id)?.status;
    if (status !== undefined && DEFAULT_ATTENTION_STATUSES.includes(status)) reasons.push(`status ${status}`);
    if (contact !== undefined && Math.floor((T - contact) / DAY) > DEFAULT_STALE_DAYS) reasons.push(`no contact for ${Math.floor((T - contact) / DAY)} days`);
    return reasons.length === 0 ? undefined : { id, kind, reasons };
  };
  return [
    ...people.map((person) => flag(String(person.contactid), "person", lastContact.get(String(person.contactid)))),
    ...organisations.map((organisation) => flag(String(organisation.accountid), "organisation", organisationContact.get(String(organisation.accountid)))),
  ].filter((flagged): flagged is Flagged => flagged !== undefined);
}

describe("TS-36 the stakeholders who need attention at T (SYN 9.4)", () => {
  it("fr_025 the pack has stakeholders to count at all (a count of an empty pack would prove nothing)", () => {
    expect(rowsOf("contacts").length).toBeGreaterThan(0);
    expect(rowsOf("srih_interactions").length).toBeGreaterThan(0);
  });

  it(`fr_025 exactly ${EXPECTED_COUNT} stakeholders need attention under the default thresholds`, () => {
    const own = f025Stakeholders();
    const flagged = needingAttention().filter((one) => own.has(one.id));
    const detail = flagged.map((one) => `${one.kind} ${one.id}: ${one.reasons.join("; ")}`).join("\n");
    expect(flagged.length, `${flagged.length} need attention:\n${detail}`).toBe(EXPECTED_COUNT);
  });
});
