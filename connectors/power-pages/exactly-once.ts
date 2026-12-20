// CON-21 hands each submission on once, by identifier (F-039 FR-008; research R-09; DEC-F039-05). There is no `createdon`
// cursor: a cursor can skip a submission that arrives late, an identifier cannot. Each page is added here as it is read;
// `finish` records the identifiers of what is handed on, so the record exists before the caller has the result.
import type { SharedErrorCategory } from "../shared/types";
import { mapSubmissionRow } from "./mapping";
import type { HandedOnSubmissions, PortalSubmission, SubmissionReadResult } from "./port";

const ID_COLUMN = "srih_consultationsubmissionid";

export interface ReadAccumulator {
  /** Takes one page's rows. `problemsOf` says whether a row fits the contract; a row that does not is rejected. */
  addPage(rows: unknown[]): void;
  /** Records the identifiers handed on, then gives the result. `interruptedBy` is why the read stopped early, or null. */
  finish(interruptedBy: SharedErrorCategory | null): SubmissionReadResult;
  /** The names of the columns and fields left out so far. */
  omittedFieldNames(): string[];
}

export function createReadAccumulator(
  handedOn: HandedOnSubmissions, approvedDataClasses: readonly string[], problemsOf: (row: unknown) => number,
): ReadAccumulator {
  const seenInThisRead = new Set<string>();
  const items: PortalSubmission[] = [];
  const rejected: SubmissionReadResult["rejected"] = [];
  const omitted = new Set<string>();
  let duplicatesSkipped = 0;

  return {
    addPage(rows) {
      for (const row of rows) {
        const id = String((row as Record<string, unknown> | null)?.[ID_COLUMN] ?? "unknown");
        if (problemsOf(row) > 0) {
          rejected.push({ submissionId: id, category: "bad_data" });
          continue;
        }
        if (handedOn.has(id) || seenInThisRead.has(id)) {
          duplicatesSkipped += 1;
          continue;
        }
        const mapped = mapSubmissionRow(row, approvedDataClasses);
        mapped.omittedFieldNames.forEach((name) => omitted.add(name));
        // Nothing of the item may be passed on, so it is neither handed on nor recorded.
        if (mapped.item === undefined) continue;
        seenInThisRead.add(id);
        items.push(mapped.item);
      }
    },
    finish(interruptedBy) {
      handedOn.addAll([...seenInThisRead]);
      return { handedOn: items, rejected, duplicatesSkipped, interruptedBy };
    },
    omittedFieldNames: () => [...omitted],
  };
}
