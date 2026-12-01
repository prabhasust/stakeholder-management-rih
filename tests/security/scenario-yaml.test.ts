// Security tests: a crafted scenario file cannot exhaust memory or run code. FR-002, NFR-007, TM-01, T-SEC-YAML.
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readScenarioFile } from "../../mocks/scenario-engine/scenario-file";
import { validateScenario } from "../../mocks/scenario-engine/scenario-validator";
import type { ScenarioRefusal } from "../../mocks/scenario-engine/types";

function fileWith(text: string): { root: string; id: string } {
  const root = mkdtempSync(join(tmpdir(), "f043-yaml-"));
  mkdirSync(join(root, "samples"));
  writeFileSync(join(root, "samples", "crafted.yaml"), text);
  return { root, id: "samples/crafted" };
}

function refusalWhileReading(text: string): ScenarioRefusal {
  const { root, id } = fileWith(text);
  try { validateScenario(readScenarioFile(id, root)); } catch (error) { return error as ScenarioRefusal; }
  throw new Error("the file was accepted");
}

const BILLION_LAUGHS = [
  "a: &a [x, x, x, x, x, x, x, x, x]",
  "b: &b [*a, *a, *a, *a, *a, *a, *a, *a, *a]",
  "c: &c [*b, *b, *b, *b, *b, *b, *b, *b, *b]",
  "d: &d [*c, *c, *c, *c, *c, *c, *c, *c, *c]",
  "e: &e [*d, *d, *d, *d, *d, *d, *d, *d, *d]",
  "f: &f [*e, *e, *e, *e, *e, *e, *e, *e, *e]",
  "g: &g [*f, *f, *f, *f, *f, *f, *f, *f, *f]",
  "scenario: boom",
  "mode: fast",
  "steps: *g",
  "trace: [FR-002]",
].join("\n");

describe("F-043 scenario file security", () => {
  it("TM-01 refuses a 1 KB alias-expansion file in under 1 second with memory growth under 100 MB", () => {
    expect(BILLION_LAUGHS.length).toBeLessThan(1024);
    const before = process.memoryUsage().heapUsed;
    const started = Date.now();
    const refusal = refusalWhileReading(BILLION_LAUGHS);
    expect(Date.now() - started).toBeLessThan(1000);
    expect(process.memoryUsage().heapUsed - before).toBeLessThan(100 * 1024 * 1024);
    expect(refusal.rule).toBe("schema-violation");
  });

  it("NFR-007 refuses a 65 KB file as file-too-large before parsing it", () => {
    const refusal = refusalWhileReading(`scenario: big\n# ${"x".repeat(65 * 1024)}\n`);
    expect(refusal.rule).toBe("file-too-large");
  });

  it("TM-01 refuses a !!js/function tag", () => {
    const refusal = refusalWhileReading("scenario: !!js/function 'function () { return 1; }'\nmode: fast\nsteps: []\ntrace: [FR-002]\n");
    expect(refusal.rule).toBe("schema-violation");
  });

  it("TM-01 refuses a duplicate key and a file that is not a mapping", () => {
    expect(refusalWhileReading("scenario: a\nscenario: b\nmode: fast\n").rule).toBe("schema-violation");
    expect(refusalWhileReading("- just\n- a list\n").rule).toBe("schema-violation");
  });
});
