// F-030 (DEC-F031-PACK-01, pr feedback 6 ruling 3): what the risk answer key says once F-030's risks are in the records seed.
// F-030's small cases add two risks (rows 30001 and 30002 of the risk table) to the register lists and, for the open one, to the 5 x 5 matrix.
// A row filter cannot undo that, so an earlier feature's pack test adds F-030's risks to the base key it compares with, and then compares every
// number, `counts` and `total` included. The expected change is worked out from the key's own risk ids and the seed's rows, never from F-030's
// generator.
import { readFileSync } from "node:fs";

/** F-030's rows are numbered from 30001; the last group of an id is the row number (`5eed0009-0000-4000-8000-000000030001`). */
const F030_RISK_ID = /^[0-9a-f]{8}-0000-4000-8000-0000000[3]\d{4}$/;

interface RiskView { filter: unknown; ids: string[]; total: number }
interface MatrixView { filter: unknown; counts: number[] }
interface RiskKeyEntry { caseId: string; register?: RiskView[]; matrix?: MatrixView[] }
interface RiskKey { entries: RiskKeyEntry[] }
interface SeedRow { "@srih.entitySet"?: string; srih_riskid?: string; srih_likelihood?: number; srih_consequence?: number; srih_status?: string }

/** The F-030 risks among a view's ids. A view lists every id it holds, so its `total` goes up by this many. */
export const f030RisksIn = (ids: readonly string[]): string[] => ids.filter((id) => F030_RISK_ID.test(id));

/** The matrix cell of a risk: likelihood and consequence 1 to 5, row by row (likelihood 4, consequence 4 is cell 18). */
const cellOf = (likelihood: number, consequence: number): number => (likelihood - 1) * 5 + (consequence - 1);

/**
 * The one matrix cell F-030 can add to: its open risks' cell, from the seed. F-030's closed risk is not in a matrix.
 * Named, so the test says what it expects (`F030_OPEN_RISK_CELL`) and the number is not typed into a comparison.
 */
export function f030OpenRiskCells(): number[] {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ mockSeedForm: SeedRow }> };
  return seed.records.map((record) => record.mockSeedForm)
    .filter((row) => row["@srih.entitySet"] === "srih_risks" && F030_RISK_ID.test(String(row.srih_riskid)) && row.srih_status !== "closed")
    .map((row) => cellOf(Number(row.srih_likelihood), Number(row.srih_consequence)));
}

/**
 * The base risk key plus F-030's risks. Each register view's `total` goes up by the F-030 risks among that view's ids. A matrix goes up by nothing
 * (the reader cannot see F-030's open risk) or by one in each cell F-030's open risks sit in (the reader can); the matrix of the key under test
 * is checked to be one of those two, and is then the expected one. Everything else of every entry is left as the base has it.
 */
export function riskKeyWithF030Risks(base: unknown, now: unknown): unknown {
  const expected = JSON.parse(JSON.stringify(base)) as RiskKey;
  const nowEntries = (now as RiskKey).entries;
  const openCells = f030OpenRiskCells();
  // F-030 adds no entry, so the entries line up by place (a case id repeats for different users, so it cannot be the key).
  if (nowEntries.length !== expected.entries.length) throw new Error(`f030-risk-key-entry-count ${nowEntries.length} against ${expected.entries.length}`);
  for (const [place, entry] of expected.entries.entries()) {
    const current = nowEntries[place];
    if (current.caseId !== entry.caseId) throw new Error(`f030-risk-key-entry-order ${place}`);
    (entry.register ?? []).forEach((view, at) => { view.total += f030RisksIn(current.register?.[at]?.ids ?? []).length; });
    (entry.matrix ?? []).forEach((matrix, at) => {
      const seen = matrix.counts.map((count, cell) => (current.matrix?.[at]?.counts[cell] ?? count) - count);
      const withF030 = matrix.counts.map((count, cell) => count + openCells.filter((one) => one === cell).length);
      const unchanged = seen.every((difference) => difference === 0);
      const added = seen.every((difference, cell) => difference === withF030[cell] - matrix.counts[cell]);
      if (!unchanged && !added) throw new Error(`f030-risk-key-matrix ${place}: ${JSON.stringify(seen)}`);
      if (added) matrix.counts = withF030;
    });
  }
  return expected;
}
