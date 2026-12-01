// TS-42 FR-023 SC-007: the commands never sign in, never call Azure and never write inside the repository.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { describeCase, printed, wroteNothing } from "../fixtures/f011/describe-helpers";

const COMMAND_FILES = [...readdirSync("scripts/hosting").map((name) => `scripts/hosting/${name}`), "scripts/check-profile.ts", ...readdirSync("scripts/profile-check").map((name) => `scripts/profile-check/${name}`)].filter((name) => name.endsWith(".ts"));

const NETWORK_MODULES = /from\s+["'](?:node:)?(?:http|https|http2|net|tls|dns|dgram|undici|axios|node-fetch|ws)["']|\bfetch\s*\(|XMLHttpRequest|WebSocket/;
// A direct call such as spawnSync("..."); a method call such as pattern.exec(text) starts no process.
const PROCESS_CALL = /(?<![.\w])(spawn|spawnSync|exec|execSync|execFile|execFileSync|fork)\s*\(\s*([^,)\s]*)/g;

describe("TS-42 FR-023 no sign-in, no network, no process but bicep", () => {
  it("finds the command files", () => {
    expect(COMMAND_FILES).toEqual(expect.arrayContaining(["scripts/hosting/describe-hosting.ts", "scripts/hosting/build-parameters.ts", "scripts/check-profile.ts"]));
  });

  it.each(COMMAND_FILES)("%s never calls az and imports no network module", (file) => {
    const text = readFileSync(file, "utf8");
    expect(text).not.toMatch(NETWORK_MODULES);
    expect(text).not.toMatch(/["'`]az["'`\s]|\baz\s+(login|deployment|group|account)/);
    expect(text).not.toMatch(/\bazd\b|\bpac\s+auth\b|DefaultAzureCredential|@azure\//);
  });

  it.each(COMMAND_FILES)("%s starts only the bicep program, if it starts any", (file) => {
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(PROCESS_CALL)) {
      expect(match[2], `${file}: ${match[0]}`).toBe('"bicep"');
    }
  });

  it("--out inside the repository is refused and nothing is written", () => {
    const run = describeCase({ target: "SIM-DEV", outFolder: "tests/fixtures/f011/describe-out-must-not-exist" });
    expect(run.outcome.exitCode).toBe(1);
    expect(printed(run)).toMatch(/inside the repository/i);
    expect(wroteNothing(run)).toBe(true);
  });
});
