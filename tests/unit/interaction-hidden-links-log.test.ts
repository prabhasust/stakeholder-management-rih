// CR-F016-09 condition 2 (DEC-F016-CR09, 8 Dec 2026): every hidden-links question is written to the access log, one
// entry for each, whatever the store answers. The entry names the interaction and never the answer or a person.
import { describe, expect, it } from "vitest";
import type { AccessLogEntryInput as StoredEntry } from "../../connectors/record-store/port";
import { createFailureResult, createSuccessResult } from "../../connectors/shared/result";
import { createAccessLog } from "../../services/bff/src/access/access-log";
import { hiddenLinkProblem } from "../../services/bff/src/api/interaction-write-doors";
import type { RegisterReader } from "../../services/bff/src/register/register-reads";

const INTERACTION = "5eed0003-0000-4000-8000-000000000001";
const CALLER = "0e5a1000-0000-5000-8000-000000000101";
const done = { operation: "hasHiddenLinks", durationMilliseconds: 0, retryCount: 0 };

type Answer = { hidden: boolean } | "unavailable";

/** A reader whose store gives one answer, over the real access log writing into `entries`. */
function readerAnswering(answer: Answer, entries: StoredEntry[], logWritable = true): RegisterReader {
  const accessLog = createAccessLog({
    store: {
      appendAccessLogEntry: async (_context, entry) => {
        if (!logWritable) return createFailureResult({ ...done, category: "unavailable" });
        entries.push(entry);
        return createSuccessResult({ ...done, value: { id: entry.id } });
      },
    },
    serviceContext: () => ({}) as never,
    newId: () => `entry-${entries.length + 1}`,
  });
  const store = {
    hasHiddenLinks: async () => (answer === "unavailable"
      ? createFailureResult({ ...done, category: "unavailable" })
      : createSuccessResult({ ...done, value: answer })),
  };
  return {
    request: { store, caller: { objectId: CALLER, requestId: "request-1" }, user: undefined, dependencies: { accessLog, diagnostics: { record: () => undefined } } },
    settingsStoreFailure: () => undefined,
  } as unknown as RegisterReader;
}

describe("CR-F016-09 condition 2: each hidden-links question is in the access log", () => {
  it.each([
    ["no", { hidden: false } as Answer, "allowed"],
    ["yes", { hidden: true } as Answer, "allowed"],
    ["no answer", "unavailable" as Answer, "failed"],
  ])("fr_021 the store answering %s writes one entry", async (_name, answer, outcome) => {
    const entries: StoredEntry[] = [];
    await hiddenLinkProblem(readerAnswering(answer, entries), INTERACTION);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      actingUser: CALLER, requestId: "request-1", action: "read", outcome, recordTable: "srih_interaction", recordIds: INTERACTION, recordCount: 1,
    });
    expect(entries[0].detail).toContain("check=hidden_links");
    expect(entries[0].detail).not.toMatch(/true|false/);
  });

  it("fr_021 when the entry cannot be written the change is refused as log_unavailable", async () => {
    const outcome = await hiddenLinkProblem(readerAnswering({ hidden: false }, [], false), INTERACTION);
    expect(outcome).toEqual({ kind: "problem", problem: { kind: "log_unavailable" } });
  });
});
