// F-010 FR-026, SYN-SEED-01: the generator check `shell-coverage` stops generation when a kind of account the shell
// tests need (data-model.md 5.2) has no account, and passes on the generated directory.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DirectoryStopped } from "../../data/synthetic/directory/directory-labels";
import { buildWithLog, builtDirectoryPack, DIRECTORY_CONFIG, temporaryFolder } from "../helpers/directory-build";

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the test changes nested configuration

const config = (): Json => JSON.parse(readFileSync(DIRECTORY_CONFIG, "utf8")) as Json;

/** Builds with a changed directory configuration and returns the refusal message, or "" when it built. */
function buildMessage(change: (value: Json) => void): string {
  const value = config();
  change(value);
  const path = join(temporaryFolder(), "directory.json");
  writeFileSync(path, JSON.stringify(value));
  try {
    buildWithLog({ configPath: path });
    return "";
  } catch (error) {
    expect(error).toBeInstanceOf(DirectoryStopped);
    return (error as Error).message;
  }
}

describe("shell-coverage", () => {
  it("passes on the generated directory", () => {
    expect(() => builtDirectoryPack()).not.toThrow();
  });

  it("fails when no account holds only the Relationship Owner role", () => {
    // Put the storyline regulatory manager back in the engager group only (the F-004 arrangement).
    const message = buildMessage((value) => {
      value.storylineAccounts.find((account: Json) => account.roleKey === "regulatory-manager").hubGroupPersonaKeys = ["engager"];
    });
    expect(message).toContain("shell-coverage");
  });

  it("fails when a role has no account of its own", () => {
    const message = buildMessage((value) => {
      value.personas.find((persona: Json) => persona.personaKey === "compliance-reviewer").accounts = 0;
    });
    expect(message).toContain("shell-coverage");
  });

  it("fails when no account holds the board-reader group", () => {
    const message = buildMessage((value) => {
      value.personas.find((persona: Json) => persona.personaKey === "board-report-reader").accounts = 0;
    });
    expect(message).toContain("shell-coverage");
  });

  it("fails when no account holds two or more roles", () => {
    const message = buildMessage((value) => {
      value.personas.find((persona: Json) => persona.personaKey === "relationship-owner").alsoHeldByCount = 0;
    });
    expect(message).toContain("shell-coverage");
  });
});
