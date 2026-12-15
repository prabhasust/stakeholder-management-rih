// A matching run the record store failed must not become the kept reply of its Idempotency-Key (F-018; F-013 rule
// RDC-04). once() keeps refusals such as 404 or 412, so a failed run never answers with one of them.
import { describe, expect, it } from "vitest";
import { createFailureResult } from "../../connectors/shared/result";
import type { SharedErrorCategory } from "../../connectors/shared/types";
import { problemOfFailedRun } from "../../services/bff/src/api/capture-write-doors";
import type { RegisterReader } from "../../services/bff/src/register/register-reads";

const reader = { settingsStoreFailure: () => undefined } as unknown as RegisterReader;
const failureOf = (category: SharedErrorCategory) =>
  createFailureResult({ operation: "updateRecord", category, durationMilliseconds: 0, retryCount: 0 });

describe("rdc_04 the reply of a run the store failed", () => {
  it.each<[SharedErrorCategory, string]>([
    ["conflict", "unavailable"],
    ["not_found", "unavailable"],
    ["not_allowed", "unavailable"],
    ["unavailable", "unavailable"],
    ["timeout", "outcome_unknown"],
    ["throttled", "throttled"],
    ["log_unavailable", "log_unavailable"],
  ])("rdc_04 a store %s is answered %s, which is never kept", (category, kind) => {
    expect(problemOfFailedRun(reader, failureOf(category))).toMatchObject({ kind: "problem", problem: { kind } });
  });
});
