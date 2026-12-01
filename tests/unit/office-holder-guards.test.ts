// Guard tests for the supplied list for FR-015 and FR-020 (TS-20, contracts/generator-cli.md section 1).
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { OfficeHolderListError, isInsideCheckout, isPipeline, readSuppliedListFile } from "../../data/synthetic/office-holder-list";

function temporaryFolder(): string {
  return mkdtempSync(join(tmpdir(), "f048-guards-"));
}

/** A folder that looks like a git checkout: it holds a `.git` entry. */
function checkoutFolder(): string {
  const folder = temporaryFolder();
  mkdirSync(join(folder, ".git"));
  return folder;
}

function codeOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    if (error instanceof OfficeHolderListError) return error.message;
    throw error;
  }
  return "no refusal";
}

describe("FR-015 supplied list in a pipeline", () => {
  it("is recognised by any of CI, GITHUB_ACTIONS or TF_BUILD with a value", () => {
    for (const name of ["CI", "GITHUB_ACTIONS", "TF_BUILD"]) expect(isPipeline({ [name]: "true" }), name).toBe(true);
    expect(isPipeline({})).toBe(false);
    expect(isPipeline({ CI: "" })).toBe(false);
  });

  it("is refused before the path is touched", () => {
    const missing = join(temporaryFolder(), "no-such-list.csv");
    expect(codeOf(() => readSuppliedListFile({ listPath: missing, outputPath: temporaryFolder(), env: { CI: "true" } }))).toBe("supplied-list-in-pipeline");
  });
});

describe("FR-015 supplied list inside a checkout", () => {
  it("finds a .git entry in any ancestor", () => {
    const checkout = checkoutFolder();
    mkdirSync(join(checkout, "deep/er"), { recursive: true });
    expect(isInsideCheckout(join(checkout, "deep/er/list.csv"))).toBe(true);
    expect(isInsideCheckout(join(temporaryFolder(), "list.csv"))).toBe(false);
  });

  it("refuses a list inside a checkout", () => {
    const checkout = checkoutFolder();
    writeFileSync(join(checkout, "list.csv"), "name,organisation\nAda Example,Org\n");
    expect(codeOf(() => readSuppliedListFile({ listPath: join(checkout, "list.csv"), outputPath: temporaryFolder(), env: {} }))).toBe("supplied-list-inside-checkout");
  });

  it("refuses a symbolic link made outside a checkout that points into one", () => {
    const checkout = checkoutFolder();
    writeFileSync(join(checkout, "list.csv"), "name,organisation\nAda Example,Org\n");
    const link = join(temporaryFolder(), "innocent-looking.csv");
    symlinkSync(join(checkout, "list.csv"), link);
    expect(codeOf(() => readSuppliedListFile({ listPath: link, outputPath: temporaryFolder(), env: {} }))).toBe("supplied-list-inside-checkout");
  });
});

describe("FR-015 output inside a checkout", () => {
  it("refuses an output folder inside a checkout, also one that does not exist yet", () => {
    const checkout = checkoutFolder();
    const list = join(temporaryFolder(), "list.csv");
    writeFileSync(list, "name,organisation\nAda Example,Org\n");
    expect(codeOf(() => readSuppliedListFile({ listPath: list, outputPath: join(checkout, "not/yet/made"), env: {} }))).toBe("output-inside-checkout");
  });

  it("refuses an output folder that is a link into a checkout", () => {
    const checkout = checkoutFolder();
    const link = join(temporaryFolder(), "out-link");
    symlinkSync(checkout, link);
    const list = join(temporaryFolder(), "list.csv");
    writeFileSync(list, "name,organisation\nAda Example,Org\n");
    expect(codeOf(() => readSuppliedListFile({ listPath: list, outputPath: join(link, "out"), env: {} }))).toBe("output-inside-checkout");
  });
});

describe("FR-020 the order of the checks", () => {
  it("checks the list's place before the output's place, and both before the list's content", () => {
    const checkout = checkoutFolder();
    writeFileSync(join(checkout, "bad.csv"), "not a list at all");
    expect(codeOf(() => readSuppliedListFile({ listPath: join(checkout, "bad.csv"), outputPath: join(checkout, "out"), env: {} }))).toBe("supplied-list-inside-checkout");
    const outside = join(temporaryFolder(), "bad.csv");
    writeFileSync(outside, "not a list at all");
    expect(codeOf(() => readSuppliedListFile({ listPath: outside, outputPath: join(checkout, "out"), env: {} }))).toBe("output-inside-checkout");
    expect(codeOf(() => readSuppliedListFile({ listPath: outside, outputPath: temporaryFolder(), env: {} }))).toBe("supplied-list-line-invalid line 1");
  });

  it("gives the identifier: the first 16 hex characters of the SHA-256 of the file bytes", () => {
    const list = join(temporaryFolder(), "list.csv");
    writeFileSync(list, "name,organisation\nAda Example,Org\n");
    const read = readSuppliedListFile({ listPath: list, outputPath: temporaryFolder(), env: {} });
    expect(read.listIdentifier).toMatch(/^[0-9a-f]{16}$/);
    expect(read.entries).toHaveLength(1);
  });
});
