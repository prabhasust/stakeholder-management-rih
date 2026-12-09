// F-027: the answer key's verdict for each record the report rows derive from, so a test can ask "may this viewer be
// shown this record?" without working the access rule out again.
import type { ViewerKey } from "../../data/synthetic/reports-answer-key";
import { recordsSeed, reportsKey, type ReportsKeyItem } from "./reports-pack-files";

const ID_KEY: Record<string, string> = {
  accounts: "accountid", contacts: "contactid", srih_interactions: "srih_interactionid",
  srih_commitments: "srih_commitmentid", srih_risks: "srih_riskid",
};

export interface KeyedRecord {
  id: string;
  entitySet: string;
  scope: string;
  sensitivity: string;
  form: Record<string, unknown>;
}

/** The records of the records seed that a report row or a drill-through row can name, by record id. */
export function seededReportRecords(): Map<string, KeyedRecord & { itemId: string }> {
  return new Map(recordsSeed().records.flatMap((item) => {
    const form = item.mockSeedForm as Record<string, unknown>;
    const entitySet = String(form["@srih.entitySet"]);
    const idColumn = ID_KEY[entitySet];
    if (idColumn === undefined || typeof form[idColumn] !== "string") return [];
    const id = form[idColumn] as string;
    return [[id, { id, itemId: item.itemId, entitySet, scope: item.scope, sensitivity: item.sensitivity, form }]];
  }));
}

// A link row's verdict is about the link, not about either record, so it says nothing about one record.
const RECORD_TABLES = new Set(["Organisations", "Stakeholders", "Interactions", "Commitments", "Risks"]);

/** The record id a key item's row is derived from, through the records-store item it names. */
function sourceRecordIds(item: ReportsKeyItem, idByItem: Map<string, string>): string[] {
  return item.seededBackends.filter((backend) => backend.sysId === "SYS-006").flatMap((backend) => idByItem.get(backend.itemId) ?? []);
}

/** Per record id, the key's T-RF-01 verdict for each viewer. */
export function rowVerdicts(): Map<string, Record<ViewerKey, "returned" | "not-returned">> {
  const idByItem = new Map([...seededReportRecords().values()].map((record) => [record.itemId, record.id]));
  const verdicts = new Map<string, Record<ViewerKey, "returned" | "not-returned">>();
  for (const item of reportsKey().items) {
    const ringFence = item.connectorTests.find((test) => test.testId === "T-RF-01");
    // A restricted plant row names an ordinary record as the source of its words; its verdict is about the plant.
    if (!ringFence || item.itemKind === "restricted-plant-row" || !RECORD_TABLES.has(String(item.table))) continue;
    for (const recordId of sourceRecordIds(item, idByItem)) {
      verdicts.set(recordId, ringFence.expectedByViewer as Record<ViewerKey, "returned" | "not-returned">);
    }
  }
  return verdicts;
}
