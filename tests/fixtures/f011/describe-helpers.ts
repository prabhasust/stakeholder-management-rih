// Helpers to run the describe step in a test with no Bicep CLI: a fake toolchain stands in for `bicep`.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DescribeOutcome, Toolchain, describeHosting } from "../../../scripts/hosting/describe-hosting";
import { JsonObject, JsonValue, loadArtefacts, loadFixture, loadReferences } from "./build-profile";
import { newTempFolder, writeTempJson } from "./run-cli";

export const PINNED_BICEP = "0.37.4";

export interface FakeToolchain extends Toolchain {
  /** The entry templates the step asked to compile, in order. */
  compiled: string[];
}

/** `null` stands for a Bicep CLI that is not installed. */
export function fakeToolchain(version: string | null = PINNED_BICEP): FakeToolchain {
  const compiled: string[] = [];
  return {
    compiled,
    bicepVersion: () => version ?? undefined,
    compile: (templatePath: string) => {
      compiled.push(templatePath);
      return JSON.stringify({ $schema: "fake", resources: [], source: templatePath });
    },
  };
}

export interface DescribeCase {
  profile?: JsonObject;
  fixture?: "ust-internal" | "client";
  target: string;
  references?: JsonObject;
  artefacts?: JsonObject;
  recovery?: boolean;
  toolchain?: Toolchain;
  /** Where to write; a new, not yet existing folder inside the temporary folder by default. */
  outFolder?: string;
}

export interface DescribeRun {
  outcome: DescribeOutcome;
  outFolder: string;
}

/** Writes the inputs to temporary files and runs the describe step on them. */
export function describeCase(options: DescribeCase): DescribeRun {
  const fixture = options.fixture ?? "ust-internal";
  const outFolder = options.outFolder ?? join(newTempFolder("f011-describe-"), "out");
  const outcome = describeHosting(
    {
      profilePath: writeTempJson(options.profile ?? loadFixture(fixture), "f011-profile-"),
      target: options.target,
      referencesPath: writeTempJson(options.references ?? loadReferences(fixture), "f011-references-"),
      artefactsPath: writeTempJson(options.artefacts ?? loadArtefacts(options.target === "mock-hub"), "f011-artefacts-"),
      recovery: options.recovery ?? false,
      outFolder,
    },
    options.toolchain ?? fakeToolchain(),
  );
  return { outcome, outFolder };
}

/** The `parameters` object of the written parameters.json, with each `{ value }` unwrapped. */
export function readParameters(run: DescribeRun): { [name: string]: JsonValue } {
  const file = JSON.parse(readFileSync(join(run.outFolder, "parameters.json"), "utf8")) as { parameters: { [name: string]: { value: JsonValue } } };
  return Object.fromEntries(Object.entries(file.parameters).map(([name, entry]) => [name, entry.value]));
}

export function wroteNothing(run: DescribeRun): boolean {
  return !existsSync(run.outFolder);
}

/** Every scalar in a JSON value, so a test can ask "where did this value come from?". */
export function leafValues(value: JsonValue, into = new Set<JsonValue>()): Set<JsonValue> {
  if (Array.isArray(value)) value.forEach((item) => leafValues(item, into));
  else if (value !== null && typeof value === "object") Object.values(value).forEach((item) => leafValues(item, into));
  else into.add(value);
  return into;
}

/** The text a person sees: every line the step printed, standard output and errors together. */
export function printed(run: DescribeRun): string {
  return [...run.outcome.lines, ...run.outcome.errors].join("\n");
}
