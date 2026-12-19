// F-042 T025 (T-RP-05; FR-009, CF-04, NFR-SEC-A11): the reporting connector holds no access rule. Static: nothing under
// connectors/reporting-tool/ imports the access model, and the port takes no audience. Who may see which rows is the hub's,
// decided before the push (FR-009); the connector only carries the rows it is given.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { expectRanAtLeastOne } from "../helpers/answer-key-cases";

const FOLDER = "connectors/reporting-tool";
const sources = readdirSync(FOLDER).filter((name) => name.endsWith(".ts")).map((name) => ({ name, text: readFileSync(`${FOLDER}/${name}`, "utf8") }));
const code = (text: string) => text.split("\n").filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line)).join("\n");

describe("T-RP-05 CON-26 holds no access rule", () => {
  it("has source files to check", () => {
    expectRanAtLeastOne(sources.length);
  });

  it("imports nothing from packages/access-model, services/ or apps/", () => {
    for (const { name, text } of sources) {
      for (const line of text.split("\n").filter((candidate) => /^\s*(import|export)\b.*\bfrom\b/.test(candidate))) {
        expect(line, `${name}: ${line}`).not.toMatch(/access-model|\/services\/|\/apps\/|canSee|decideAction/);
      }
    }
  });

  it("names no audience, scope clearance or role in its code, and its port takes no audience", () => {
    const port = code(readFileSync(`${FOLDER}/port.ts`, "utf8"));
    expect(port).not.toMatch(/audience/i);
    for (const { name, text } of sources) expect(code(text), name).not.toMatch(/canSee|clearance|hubWideClearance|UserAccess|audienceAccess/);
  });
});
