// CR-F016-09 condition 2 (DEC-F016-CR09, 8 Dec 2026): every hidden-links question is written to the access log, one
// entry for each, whatever the store answers. The entry names the interaction and never the answer or a person.
// The written entry must fit F-006's access-log schema, `detail` pattern included (pr feedback 4, B1).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import type { AccessLogEntryInput as StoredEntry } from "../../connectors/record-store/port";
import { createFailureResult, createSuccessResult } from "../../connectors/shared/result";
import { createAccessLog } from "../../services/bff/src/access/access-log";
import { hiddenLinkProblem } from "../../services/bff/src/api/interaction-write-doors";
import type { RegisterReader } from "../../services/bff/src/register/register-reads";

const INTERACTION = "5eed0003-0000-4000-8000-000000000001";
const CALLER = "0e5a1000-0000-5000-8000-000000000101";
const REQUEST = "7e570000-0000-4000-8000-000000000001";
const done = { operation: "hasHiddenLinks", durationMilliseconds: 0, retryCount: 0 };

type Answer = { hidden: boolean } | "unavailable";

/** F-006's schema for one entry. Its `x-` keywords are notes for the table builder, so Ajv is told to pass over them. */
function accessLogEntryValidator() {
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictTypes: false, strictRequired: false });
  addFormats(ajv);
  ajv.addVocabulary(["x-table", "x-scope-rule", "x-includes", "x-required-on-create", "x-data-class"]);
  return ajv.compile(JSON.parse(readFileSync("packages/canonical-model/schemas/access-log-entry.schema.json", "utf8")) as object);
}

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
    newId: () => "e1710000-0000-4000-8000-000000000001",
  });
  const store = {
    hasHiddenLinks: async () => (answer === "unavailable"
      ? createFailureResult({ ...done, category: "unavailable" })
      : createSuccessResult({ ...done, value: answer })),
  };
  return {
    request: { store, caller: { objectId: CALLER, requestId: REQUEST }, user: undefined, dependencies: { accessLog, diagnostics: { record: () => undefined } } },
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
      actingUser: CALLER, requestId: REQUEST, action: "read", outcome, recordTable: "srih_interaction", recordIds: INTERACTION, recordCount: 1,
    });
    const validate = accessLogEntryValidator();
    expect(validate(entries[0]), JSON.stringify(validate.errors)).toBe(true);
    expect(entries[0].detail).toContain("action=hidden_links");
    expect(entries[0].detail).not.toMatch(/true|false/);
  });

  it("fr_021 when the entry cannot be written the change is refused as log_unavailable", async () => {
    const outcome = await hiddenLinkProblem(readerAnswering({ hidden: false }, [], false), INTERACTION);
    expect(outcome).toEqual({ kind: "problem", problem: { kind: "log_unavailable" } });
  });
});
