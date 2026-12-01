// TS-16 FR-005 FR-023: result assembly, exit codes, the --json contract and a command that touches nothing.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { validateAgainstSchema } from "../../scripts/profile-check/schema-subset";
import { checkProfile, formatText } from "../../scripts/profile-check/check-profile";
import { loadFixture, removeAt, setAt } from "../fixtures/f011/build-profile";
import { newTempFolder, runScript, writeTempJson } from "../fixtures/f011/run-cli";

const RESULT_SCHEMA = JSON.parse(readFileSync("contracts/environment-profile/profile-check-result.schema.json", "utf8"));
const PLACEHOLDER = "<supply: monthly budget amount in aud>";

const run = (args: string[]) => runScript("scripts/check-profile.ts", args);
const profileFile = (profile: object) => writeTempJson(profile, "f011-profile-");

describe("TS-16 FR-005 the result rule", () => {
  it("neither reasons nor placeholders gives accepted", () => {
    expect(checkProfile(loadFixture("ust-internal"), "p.json")).toMatchObject({ result: "accepted", reasons: [], placeholders: [] });
  });

  it("placeholders only give not-ready-to-deploy and list every one", () => {
    let profile = setAt(loadFixture("ust-internal"), "/environments/0/budget/monthlyAmount", PLACEHOLDER);
    profile = setAt(profile, "/mockHub/tags/owner", "<supply: owner role or team>");
    const result = checkProfile(profile, "p.json");
    expect(result.result).toBe("not-ready-to-deploy");
    expect(result.placeholders).toEqual([
      { field: "/environments/0/budget/monthlyAmount", text: PLACEHOLDER },
      { field: "/mockHub/tags/owner", text: "<supply: owner role or team>" },
    ]);
  });

  it("any reason gives refused, and the placeholders are listed too", () => {
    let profile = setAt(loadFixture("ust-internal"), "/environments/0/budget/monthlyAmount", PLACEHOLDER);
    profile = removeAt(profile, "/environments/1/addressSpace");
    const result = checkProfile(profile, "p.json");
    expect(result.result).toBe("refused");
    expect(result.reasons.length).toBeGreaterThan(0);
    expect(result.placeholders).toHaveLength(1);
  });

  it("the text output ends with the PROFILE CHECK line", () => {
    expect(formatText(checkProfile(loadFixture("ust-internal"), "p.json")).trimEnd().split("\n").pop()).toBe("PROFILE CHECK: accepted");
  });

  it("the result names the file without its folder", () => {
    expect(checkProfile(loadFixture("ust-internal"), "p.json").profile).toBe("p.json");
  });
});

describe("TS-16 FR-005 the command", () => {
  it("exits 0 for accepted, 2 for not-ready-to-deploy and 1 for refused", () => {
    expect(run([profileFile(loadFixture("ust-internal"))]).status).toBe(0);
    expect(run([profileFile(setAt(loadFixture("ust-internal"), "/mockHub/tags/owner", "<supply: owner role or team>"))]).status).toBe(2);
    expect(run([profileFile(removeAt(loadFixture("ust-internal"), "/kind"))]).status).toBe(1);
  });

  it("exits 64 with a usage line when there is no file or an unknown option", () => {
    const none = run([]);
    expect(none.status).toBe(64);
    expect(none.stderr).toMatch(/usage/i);
    expect(run(["--unknown", profileFile(loadFixture("ust-internal"))]).status).toBe(64);
  });

  it("--json prints one document that matches the result schema", () => {
    const out = run([profileFile(removeAt(loadFixture("ust-internal"), "/kind")), "--json"]);
    const document = JSON.parse(out.stdout);
    expect(validateAgainstSchema(RESULT_SCHEMA, document, { skipField: () => false })).toEqual([]);
    expect(document.result).toBe("refused");
  });

  it("the schema refuses a result with an undeclared property", () => {
    const document = { ...checkProfile(loadFixture("ust-internal"), "p.json"), extra: 1 };
    expect(validateAgainstSchema(RESULT_SCHEMA, document, { skipField: () => false }).map((i) => i.code)).toEqual(["field-unknown"]);
  });

  it("a missing file, a file that is not JSON and a file over 256 KiB give profile-unreadable and exit 1", () => {
    const folder = newTempFolder("f011-unreadable-");
    const notJson = join(folder, "bad.json");
    writeFileSync(notJson, "{ not json");
    const tooBig = join(folder, "big.json");
    writeFileSync(tooBig, JSON.stringify({ filler: "x".repeat(256 * 1024 + 1) }));
    for (const file of [join(folder, "missing.json"), notJson, tooBig]) {
      const out = run([file, "--json"]);
      expect(out.status).toBe(1);
      expect(JSON.parse(out.stdout).reasons.map((r: { code: string }) => r.code)).toEqual(["profile-unreadable"]);
    }
  });

  it("writes nothing: the folder holds the same files before and after", () => {
    const file = profileFile(loadFixture("ust-internal"));
    const folder = join(file, "..");
    const before = readdirSync(folder);
    run([file]);
    expect(readdirSync(folder)).toEqual(before);
  });
});
