// T100 (T-MCK-01, TS-MOCK-04; FR-029, NFR-INT-10, NFR-001, US4-12): the boundaries that keep test code and the domain
// apart from the rest. Runs the repository's own dependency-cruiser rules over the code, so the rules and the test
// cannot drift apart: product code imports nothing under mocks/, and packages/security-domain imports nothing outward.
import type { IFlattenedRuleSet } from "dependency-cruiser";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PrivilegedAccessConnector } from "../../connectors/privileged-access";
import { quickLimits } from "../support/conformance-harness";
import { createFakeClock } from "../support/fake-clock";

interface Violation {
  from: string;
  to: string;
  rule: { name: string; severity: string };
}

/** The repository's rule file, read as the tool reads it. */
async function loadRuleSet(): Promise<IFlattenedRuleSet> {
  const loaded = await import(/* @vite-ignore */ join(process.cwd(), ".dependency-cruiser.cjs"));
  return loaded.default ?? loaded;
}

async function violationsOverTheCode(): Promise<Violation[]> {
  const { cruise } = await import("dependency-cruiser");
  const ruleSet = await loadRuleSet();
  const { output } = await cruise(["packages", "connectors", "mocks", "services"], {
    validate: true,
    ruleSet,
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    exclude: { path: "node_modules" },
  });
  return (output as { summary: { violations: Violation[] } }).summary.violations;
}

function filesUnder(folder: string, found: string[] = []): string[] {
  for (const name of readdirSync(folder)) {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) filesUnder(path, found);
    else if (/\.tsx?$/.test(name)) found.push(path);
  }
  return found;
}

/** The rules about what may import what. `no-circular-dependencies` is left out: the one cycle it finds is in F-002's mock code. */
const BOUNDARY_RULES = [
  "security-domain-imports-nothing-outward",
  "domain-imports-nothing-outward",
  "vendor-sdks-stay-in-connectors",
  "connectors-are-independent",
  "product-code-never-imports-mocks",
];

describe("the boundaries of the three F-008 areas (dependency-cruiser rules)", () => {
  it("the boundary rules are all in the repository's rule file", async () => {
    const names = ((await loadRuleSet()).forbidden ?? []).map((rule) => rule.name);
    for (const rule of BOUNDARY_RULES) expect(names).toContain(rule);
  });

  it("no boundary rule is broken by the packages, connectors, mocks or services", async () => {
    const broken = (await violationsOverTheCode()).filter((violation) => BOUNDARY_RULES.includes(violation.rule.name));
    expect(broken.map((violation) => `${violation.rule.name}: ${violation.from} -> ${violation.to}`)).toEqual([]);
  }, 120_000);
});

describe("a mock token means nothing to a real-looking target (NFR-INT-10, US4-12)", () => {
  /** Stands in for a target the mock's credential is not valid on: it refuses any mock token, as a real tool would. */
  async function withTargetThatRefusesMockTokens<T>(use: (address: string) => Promise<T>): Promise<T> {
    const target = createServer((request, response) => {
      const refused = String(request.headers.authorization ?? "").includes("MOCK-TOKEN-");
      response.statusCode = refused ? 401 : 200;
      response.setHeader("content-type", "application/problem+json");
      response.end(JSON.stringify({ type: "unauthorised", title: "The key is not valid here", status: 401 }));
    });
    await new Promise<void>((resolve) => target.listen(0, "127.0.0.1", resolve));
    try {
      return await use(`http://127.0.0.1:${(target.address() as AddressInfo).port}`);
    } finally {
      await new Promise((resolve) => target.close(resolve));
    }
  }

  it("the privileged access connector reports the refusal as unauthorised and uses nothing from the reply", async () => {
    const failure = await withTargetThatRefusesMockTokens((address) =>
      new PrivilegedAccessConnector({
        address,
        bearer: "MOCK-TOKEN-0123456789abcdef",
        environment: "simulation",
        mode: "simulated",
        limits: quickLimits,
        clock: createFakeClock(new Date("2026-12-01T09:00:00.000Z")),
      }).readRequest("pam-00000000-0000-4000-8000-000000000001").then(() => undefined, (thrown: unknown) => thrown),
    );
    expect(failure).toMatchObject({ category: "unauthorised" });
  });
});

describe("product code and mocks stay apart", () => {
  const productFolders = ["packages", "connectors", "services", "apps"];
  const productFiles = productFolders.flatMap((folder) => {
    try {
      return filesUnder(folder);
    } catch {
      return [];
    }
  });

  it("finds product code to check", () => {
    expect(productFiles.length).toBeGreaterThan(20);
  });

  it("no product file imports anything under mocks/", () => {
    const importing = productFiles.filter((file) => /from\s+["'][^"']*\/mocks\//.test(readFileSync(file, "utf8")));
    expect(importing).toEqual([]);
  });

  it("no product file holds a mock token value", () => {
    const holding = productFiles.filter((file) => /MOCK-TOKEN-[A-Za-z0-9]/.test(readFileSync(file, "utf8")));
    expect(holding).toEqual([]);
  });
});
