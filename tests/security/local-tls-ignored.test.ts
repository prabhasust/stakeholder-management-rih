// T005 for F-004: the local TLS key must never be committed (NFR-002, FR-032, threat T-25).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("F-004 local certificate is git-ignored", () => {
  it("lists .local/ in .gitignore", () => {
    const lines = readFileSync(".gitignore", "utf8").split("\n").map((line) => line.trim());
    expect(lines).toContain(".local/");
  });

  it("makes git report the local private key as ignored", () => {
    // git check-ignore exits 0 when the path is ignored, and 1 when it is not.
    const run = () => execFileSync("git", ["check-ignore", ".local/tls/key.pem"], { encoding: "utf8" });
    expect(run().trim()).toBe(".local/tls/key.pem");
  });
});
