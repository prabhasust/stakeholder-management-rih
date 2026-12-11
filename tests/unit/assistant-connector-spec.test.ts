// T033 (US7; FR-011; connector specification; SIM-CON-09): the connector specification and the code say the same.
// §6's limits equal the defaults in connectors/assistant/settings.ts and the retry set in vendor-errors.ts; §3, §4,
// §5, §7, §8 and §10 name what FR-011 asks; connectors/assistant/SPEC.md points to the specification (T034).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ASSISTANT_OPERATIONS } from "../../connectors/assistant/port";
import {
  ATTEMPT_TIMEOUT_RANGE, BACK_OFF_JITTER_RATIO, BACK_OFF_MILLISECONDS, BREAKER_FAILURE_THRESHOLD, BREAKER_OPEN_MILLISECONDS,
  DEFAULT_ATTEMPT_TIMEOUT_MILLISECONDS, QUESTION_BUDGET_MILLISECONDS, RETRY_LIMIT, SIMULATION_ONLY_REQUEST_LIMIT, SYS_009_APPROVED_DATA_CLASSES,
} from "../../connectors/assistant/settings";
import { vendorFailureOf } from "../../connectors/assistant/vendor-errors";
import { calculateRetryDelay } from "../../connectors/shared/retry";

const SPECIFICATION = "specs/019-assistant-connector-and-ai/connector-specification.md";
const text = readFileSync(SPECIFICATION, "utf8");
// F-020 (CR-F020-02) changes this specification by a delta file, section by section, so what it adds is named there.
const DELTA = "specs/020-ai-capture-inbound/connector-specification-update.md";
const delta = readFileSync(DELTA, "utf8");
const F020_OPERATIONS: readonly string[] = ["proposeCaptureFields"];
const F020_SETTINGS: readonly string[] = ["CON11_LOG_WRITER_CONTROL_VERIFIED", "CON11_NFR_AI_12_APPROVED"];

/** The text of one numbered section, from its heading to the next `## `. */
function section(number: number, source: string = text): string {
  const start = source.indexOf(`\n## ${number}. `);
  if (start < 0) throw new Error(`The specification has no section ${number}.`);
  const end = source.indexOf("\n## ", start + 1);
  return source.slice(start, end < 0 ? undefined : end);
}

/** The value cell of one row of §6's table, by its item name. */
function limit(item: string): string {
  const row = section(6).split("\n").find((line) => line.startsWith(`| ${item} |`));
  if (!row) throw new Error(`§6 has no row "${item}".`);
  return row.split("|")[2];
}

/**
 * The numbers in a text, with thousands separators removed and code spans left out (a setting name such as
 * `CON11_ATTEMPT_TIMEOUT_MS` holds digits): "20,000 ms (`X`, 1,000 to 25,000)" → [20000, 1000, 25000].
 */
const numbersIn = (value: string): number[] => (value.replace(/`[^`]*`/g, "").match(/\d[\d,]*/g) ?? []).map((number) => Number(number.replace(/,/g, "")));

const statusReply = (status: number) => ({ kind: "reply" as const, status, headers: {}, body: "" });

describe("FR-011 §6 limits equal the code's defaults", () => {
  it("attempt limit: 20,000 ms, settable from 1,000 to 25,000", () => {
    const [attempt, lowest, highest] = numbersIn(limit("Attempt time limit"));
    expect(attempt).toBe(DEFAULT_ATTEMPT_TIMEOUT_MILLISECONDS);
    expect([lowest, highest]).toEqual([ATTEMPT_TIMEOUT_RANGE.lowest, ATTEMPT_TIMEOUT_RANGE.highest]);
  });

  it("question budget: 28,000 ms", () => {
    expect(numbersIn(limit("Question budget"))[0]).toBe(QUESTION_BUDGET_MILLISECONDS);
  });

  it("retries: 1; retried exactly a time-out, 429, 502, 503 and 504; never 400, 401, 403, 404 or 500", () => {
    expect(numbersIn(limit("Retries"))[0]).toBe(RETRY_LIMIT);
    for (const status of [429, 502, 503, 504]) {
      expect(limit("Retries")).toContain(String(status));
      expect(vendorFailureOf(statusReply(status))?.retried, String(status)).toBe(true);
    }
    for (const status of [400, 401, 403, 404, 500]) expect(vendorFailureOf(statusReply(status))?.retried, String(status)).toBe(false);
    expect(vendorFailureOf({ kind: "timeout" })?.retried).toBe(true);
    expect(vendorFailureOf({ kind: "connection_failed" })?.retried).toBe(false);
  });

  it("back-off: 500 ms on the first retry with 20% jitter (F-002 doubles the setting of 250)", () => {
    const [first, jitterPercent] = numbersIn(limit("Back-off"));
    expect(calculateRetryDelay(BACK_OFF_MILLISECONDS, 1)).toBe(first);
    expect(BACK_OFF_JITTER_RATIO * 100).toBe(jitterPercent);
  });

  it("breaker: 5 failed questions in a row, open for 30,000 ms", () => {
    const [failures, openMilliseconds] = numbersIn(limit("Breaker"));
    expect([failures, openMilliseconds]).toEqual([BREAKER_FAILURE_THRESHOLD, BREAKER_OPEN_MILLISECONDS]);
  });

  it("request limit: 1,000 per second in simulation, half of it per user", () => {
    expect(limit("Request limit")).toContain("1,000 per second");
    expect(SIMULATION_ONLY_REQUEST_LIMIT).toEqual({ requests: 1000, unit: "second" });
    expect(limit("Request limit")).toContain("50%");
  });
});

describe("FR-011 the specification names what the connector is", () => {
  it("§3 names each operation", () => {
    for (const operation of ASSISTANT_OPERATIONS) expect(section(3, F020_OPERATIONS.includes(operation) ? delta : text)).toContain(`\`${operation}\``);
  });

  it("§4 names the delegated permission and its approval", () => {
    expect(section(4)).toMatch(/Delegated permission/);
    expect(section(4)).toContain("CON11_PERMISSION_APPROVED");
  });

  it("§5 names the data classes SYS-009 may receive and the location", () => {
    for (const dataClass of SYS_009_APPROVED_DATA_CLASSES) expect(section(5)).toContain(dataClass);
    expect(section(5)).toContain("Australia");
  });

  it("§7 names every vendor error", () => {
    for (const status of ["400", "401", "403", "404", "429", "500", "502, 503, 504", "Connection refused", "No complete reply"]) {
      expect(section(7)).toContain(status);
    }
  });

  it("§8 names the three modes and the location condition", () => {
    for (const mode of ["simulated", "sandbox", "live"]) expect(section(8)).toContain(`| ${mode} |`);
    expect(section(8)).toContain("Australia");
  });

  it("§10 says what the simulation cannot prove", () => {
    expect(section(10)).toContain("cannot prove");
    expect(section(10).length).toBeGreaterThan(200);
  });
});

describe("T042 every setting settings.ts reads is in the specification and data-model §12", () => {
  const settingsCode = readFileSync("connectors/assistant/settings.ts", "utf8");
  const read = [...new Set(settingsCode.match(/CON11_[A-Z0-9_]+/g) ?? [])];
  const dataModel = readFileSync("specs/019-assistant-connector-and-ai/data-model.md", "utf8");
  const settingsTable = dataModel.slice(dataModel.indexOf("## 12."), dataModel.indexOf("\n## ", dataModel.indexOf("## 12.") + 1));

  it("settings.ts reads at least the fourteen known settings", () => {
    expect(read.length).toBeGreaterThanOrEqual(14);
  });

  it.each(read)("%s is named in the connector specification", (variable) => {
    // The delta writes each of its two as the value a person sets, such as `CON11_NFR_AI_12_APPROVED=true`.
    expect(F020_SETTINGS.includes(variable) ? delta : text).toContain(F020_SETTINGS.includes(variable) ? `\`${variable}=true\`` : `\`${variable}\``);
  });

  // F-020's two settings have their row in F-020's delta (§8, §12), not in F-019's data-model §12.
  it.each(read.filter((variable) => !F020_SETTINGS.includes(variable)))("%s is a row of data-model §12", (variable) => {
    expect(settingsTable).toContain(`| \`${variable}\` |`);
  });
});

describe("T034 connectors/assistant/SPEC.md points to the specification", () => {
  it("names the specification's path", () => {
    expect(readFileSync("connectors/assistant/SPEC.md", "utf8")).toContain(SPECIFICATION);
  });
});
