// F-026 T012 (TS-05; FR-002, FR-003, FR-007, FS-COM-03): the item rule. For each of the 22 pack cases, `open`,
// `dueState` and `boardColumn` at T equal the accountability answer key; the commitment's due-soon edges; an issue with a
// stored status other than `closed` is open and keeps its word; and the commitment and risk paths never ask the issue rule.
// Every row comes from the pack's records seed, never written by hand.
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { fromRow } from "../../connectors/record-store/mapping";
import type { StoredRecord } from "../../connectors/record-store/port";
import { addDaysTo } from "../../packages/commitment-rules";
import { accountabilityItemOf, type AccountabilityItemType } from "../../services/bff/src/accountability/accountability-rules";
import * as issueState from "../../services/bff/src/accountability/issue-state";
import { loadRecordsSeed } from "../support/records-fixtures";

vi.mock("../../services/bff/src/accountability/issue-state", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../services/bff/src/accountability/issue-state")>();
  return { ...original, issueIsOpen: vi.fn(original.issueIsOpen) };
});

interface KeyItem {
  caseId: string;
  itemId: string;
  type: AccountabilityItemType;
  status: string;
  openAtT: boolean;
  dueStateAtT: string;
  boardColumnAtT: string | null;
}

const key = JSON.parse(readFileSync("data/synthetic/answer-key/accountability-answer-key.json", "utf8")) as {
  pack: { calendarAnchorT: string };
  items: KeyItem[];
};
const T = key.pack.calendarAnchorT;

const ENTITY_SETS: Record<AccountabilityItemType, { entitySet: string; idColumn: string }> = {
  issue: { entitySet: "srih_issues", idColumn: "srih_issueid" },
  commitment: { entitySet: "srih_commitments", idColumn: "srih_commitmentid" },
  risk: { entitySet: "srih_risks", idColumn: "srih_riskid" },
};

/** The seeded row of a key item, as canonical fields the way the connector returns them. */
function seededRow(item: KeyItem): StoredRecord {
  const { entitySet, idColumn } = ENTITY_SETS[item.type];
  const found = loadRecordsSeed().records.find((record) => record.mockSeedForm["@srih.entitySet"] === entitySet && record.mockSeedForm[idColumn] === item.itemId);
  if (!found) throw new Error(`The records seed has no ${item.type} ${item.caseId}.`);
  return { ...fromRow(item.type, found.mockSeedForm), id: item.itemId, version: "1" } as StoredRecord;
}

const caseRow = (caseId: string) => {
  const item = key.items.find((candidate) => candidate.caseId === caseId);
  if (!item) throw new Error(`The answer key has no case ${caseId}.`);
  return seededRow(item);
};

describe("TS-05 open, due state and board column at T equal the answer key", () => {
  it("fr_002 fr_003 fr_007 every pack case", () => {
    let checked = 0;
    for (const item of key.items) {
      const worked = accountabilityItemOf(item.type, seededRow(item), T);
      expect({ open: worked.open, dueState: worked.dueState, boardColumn: worked.boardColumn }, item.caseId).toEqual({
        open: item.openAtT, dueState: item.dueStateAtT, boardColumn: item.boardColumnAtT,
      });
      expect(worked.status, item.caseId).toBe(item.status);
      checked += 1;
    }
    expect(checked).toBe(22);
  });
});

describe("TS-05 the due-soon edges of a commitment (F-021 rules, reused)", () => {
  it.each([
    [0, "due-soon", "open"],
    [7, "due-soon", "open"],
    [8, "none", "open"],
    [-1, "overdue", "overdue"],
  ])("fs_com_03 due T%+d is %s, in column %s", (days, dueState, column) => {
    const row = { ...caseRow("ACV-COM-OPEN"), dueDate: addDaysTo(T, days) };
    const worked = accountabilityItemOf("commitment", row, T);
    expect(worked.dueState).toBe(dueState);
    expect(worked.boardColumn).toBe(column);
    expect(worked.dueDate).toBe(addDaysTo(T, days));
  });

  it("fr_007 done shows as the closed column and cancelled is on none", () => {
    expect(accountabilityItemOf("commitment", { ...caseRow("ACV-COM-OPEN"), status: "done" }, T).boardColumn).toBe("closed");
    expect(accountabilityItemOf("commitment", { ...caseRow("ACV-COM-OPEN"), status: "cancelled" }, T).boardColumn).toBeNull();
  });
});

describe("TS-05 issues keep their stored word (Q1)", () => {
  it("fr_002 an issue with status pending is open, shows pending, and has no due date", () => {
    const worked = accountabilityItemOf("issue", { ...caseRow("ACV-ISS-OPEN"), status: "pending" }, T);
    expect(worked).toMatchObject({ open: true, status: "pending", dueDate: null, dueState: "none", boardColumn: "open" });
  });

  it("fr_002 only the exact word closed closes an issue", () => {
    expect(accountabilityItemOf("issue", { ...caseRow("ACV-ISS-OPEN"), status: "closed" }, T).open).toBe(false);
    expect(accountabilityItemOf("issue", { ...caseRow("ACV-ISS-OPEN"), status: "Closed" }, T).open).toBe(true);
  });

  it("fr_002 a risk has no due date and is open unless closed", () => {
    expect(accountabilityItemOf("risk", caseRow("ACV-RSK-OPEN"), T)).toMatchObject({ open: true, dueDate: null, dueState: "none" });
    expect(accountabilityItemOf("risk", caseRow("ACV-RSK-CLOSED"), T)).toMatchObject({ open: false, boardColumn: "closed" });
  });

  it("fr_002 the commitment and risk paths never call issueIsOpen; the issue path does", () => {
    const spy = vi.mocked(issueState.issueIsOpen);
    spy.mockClear();
    accountabilityItemOf("commitment", caseRow("ACV-COM-OPEN"), T);
    accountabilityItemOf("risk", caseRow("ACV-RSK-OPEN"), T);
    expect(spy).not.toHaveBeenCalled();
    accountabilityItemOf("issue", caseRow("ACV-ISS-OPEN"), T);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
