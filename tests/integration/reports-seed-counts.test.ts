// F-027 T008 (T-SEED-05; FR-042, SYN-SEED-03): per table, the seed's rows equal the number of records of the pack that
// qualify. The qualifying records are counted here from the records seed by their own fields, not by the generator's
// code, and the fault fixtures are left out of both sides. A count of 0 is a failure, not a pass.
import { describe, expect, it } from "vitest";
import type { MockSeedItem } from "../../data/synthetic/seed-access";
import { ordinaryRows, recordsSeed, reportsSeed, tableOf } from "../support/reports-pack-files";

const form = (record: MockSeedItem) => record.mockSeedForm as Record<string, unknown>;
const entitySet = (record: MockSeedItem) => String(form(record)["@srih.entitySet"]);

describe("T-SEED-05: seed rows equal the pack's qualifying records, per area", () => {
  const records = recordsSeed().records.filter((record) => form(record).faultFixtureId === undefined);
  const live = (set: string) => records.filter((record) => entitySet(record) === set && form(record).statecode === 0 && record.sensitivity !== "restricted");
  const seedRows = (table: string) => ordinaryRows(reportsSeed()).filter((row) => tableOf(row) === table && row.sensitivity !== "restricted");

  const confirmedInteractions = live("srih_interactions").filter((record) => form(record).srih_status === "confirmed" && (form(record).srih_removal ?? null) === null);
  const externalContacts = live("contacts").filter((record) => form(record).srih_persontype === "external");
  const interactionIds = new Set(confirmedInteractions.map((record) => String(form(record).srih_interactionid)));
  const stakeholderIds = new Set(externalContacts.map((record) => String(form(record).contactid)));
  const riskIds = new Set(live("srih_risks").map((record) => String(form(record).srih_riskid)));

  const expected: Array<[string, number]> = [
    ["Organisations", live("accounts").length],
    ["Stakeholders", externalContacts.length],
    ["Interactions", confirmedInteractions.length],
    ["InteractionLinks", live("srih_links").filter((record) => interactionIds.has(String(form(record)._srih_artefact_value)) && stakeholderIds.has(String(form(record)._srih_person_value))).length],
    ["InteractionTopics", confirmedInteractions.reduce((sum, record) => sum + ((form(record)["@srih.topics"] as unknown[] | undefined)?.length ?? 0), 0)],
    ["Commitments", live("srih_commitments").length],
    ["Risks", live("srih_risks").length],
  ];

  it.each(expected)("%s: the seed holds one row for each qualifying record", (table, count) => {
    expect(count, `the pack has no qualifying ${table} record`).toBeGreaterThan(0);
    expect(seedRows(table)).toHaveLength(count);
  });

  it("ArtefactLinks: a risk link for each link of a person to a live risk, a risk link for each risk relation to a live interaction, and a commitment link for each stakeholder on the commitment's source interaction", () => {
    const personsOf = (interactionId: string) => new Set(live("srih_links")
      .filter((record) => String(form(record)._srih_artefact_value) === interactionId && stakeholderIds.has(String(form(record)._srih_person_value)))
      .map((record) => String(form(record)._srih_person_value)));
    const riskLinks = live("srih_links").filter((record) => riskIds.has(String(form(record)._srih_artefact_value)) && stakeholderIds.has(String(form(record)._srih_person_value))).length;
    const relationLinks = live("srih_riskrelations").filter((record) => riskIds.has(String(form(record)._srih_risk_value))
      && form(record).srih_relatedtable === "srih_interaction" && interactionIds.has(String(form(record).srih_relatedrecord))).length;
    const commitmentLinks = live("srih_commitments").reduce((sum, record) => {
      const source = String(form(record)._srih_sourceinteraction_value ?? "");
      return sum + (interactionIds.has(source) ? personsOf(source).size : 0);
    }, 0);
    const total = riskLinks + relationLinks + commitmentLinks;
    expect(total).toBeGreaterThan(0);
    expect(seedRows("ArtefactLinks")).toHaveLength(total);
  });

  it("holds a restricted plant row only for a restricted record, and counts no other restricted row", () => {
    const restricted = ordinaryRows(reportsSeed()).filter((row) => row.sensitivity === "restricted");
    expect(restricted.length).toBeGreaterThanOrEqual(2);
    for (const row of restricted) expect(row.mockSeedForm.plant, row.itemId).toBe("RESTRICTED-ROW");
  });
});
