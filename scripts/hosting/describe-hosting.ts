// Command: npm run hosting:describe -- --profile <file> --target <environment|mock-hub> --references <file> --artefacts <file> [--recovery] [--out <folder>]
// Turns an accepted profile into a hosting description (template.json and parameters.json) for a person to preview and deploy.
// It never runs the Azure command line, never signs in, never deploys and makes no network call.
// The only program it starts is the Bicep CLI (FR-023, ADR-005).
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join, relative, resolve } from "node:path";
import { checkProfileFile, formatText } from "../profile-check/check-profile";
import { validateAgainstSchema } from "../profile-check/schema-subset";
import { JsonObject, JsonValue } from "../profile-check/types";
import { MOCK_HUB_TARGET, References, buildParameters, referencesIn, servedComponentIdentities, targetUnit } from "./build-parameters";

const USAGE =
  "usage: npm run hosting:describe -- --profile <file> --target <environment-name|mock-hub> --references <file> --artefacts <file> [--recovery] [--out <folder>]\n";
const REFERENCES_SCHEMA = "contracts/environment-profile/deploy-time-references.schema.json";
const LIMITS = { references: 64 * 1024, artefacts: 4 * 1024 };
const ARTEFACT_TEXT = { type: "string", minLength: 1, maxLength: 300 };
const ARTEFACT_SCHEMAS = {
  environment: { type: "object", additionalProperties: false, required: ["webApp", "bff", "backgroundService"], properties: { webApp: ARTEFACT_TEXT, bff: ARTEFACT_TEXT, backgroundService: ARTEFACT_TEXT } },
  hub: { type: "object", additionalProperties: false, required: ["mockHub"], properties: { mockHub: ARTEFACT_TEXT } },
};

export interface DescribeArgs {
  profilePath: string;
  target: string;
  referencesPath: string;
  artefactsPath: string;
  recovery: boolean;
  outFolder?: string;
}

export interface DescribeOutcome {
  exitCode: 0 | 1 | 3;
  /** What goes to standard output, in order. */
  lines: string[];
  /** What goes to standard error: refusals, never a reference value. */
  errors: string[];
  folder?: string;
}

/** The one external tool. A test replaces it, so the unit suite needs no Bicep CLI. */
export interface Toolchain {
  bicepVersion(): string | undefined;
  /** Compiles an entry template and returns the ARM template text. */
  compile(templatePath: string): string;
}

export const realToolchain: Toolchain = {
  bicepVersion() {
    const run = spawnSync("bicep", ["--version"], { encoding: "utf8" });
    return run.status === 0 ? /(\d+\.\d+\.\d+)/.exec(run.stdout)?.[1] : undefined;
  },
  compile(templatePath) {
    const run = spawnSync("bicep", ["build", templatePath, "--stdout"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    if (run.status !== 0) throw new Error(`bicep build failed for ${templatePath}: ${run.stderr.trim()}`);
    return run.stdout;
  },
};

const refuse = (...errors: string[]): DescribeOutcome => ({ exitCode: 1, lines: [], errors: errors.map((error) => `REFUSED: ${error}`) });

type Read = { value: JsonValue } | { error: string };

/** Reads a small JSON input. A file over its limit is not parsed. */
function readJson(path: string, limit: number, label: string): Read {
  try {
    if (statSync(path).size > limit) return { error: `${label} file is larger than ${limit / 1024} KiB.` };
    return { value: JSON.parse(readFileSync(path, "utf8")) as JsonValue };
  } catch {
    return { error: `${label} file is missing or is not valid JSON.` };
  }
}

function schemaErrors(label: string, schema: object, value: JsonValue): string[] {
  return validateAgainstSchema(schema, value, { skipField: () => false }).map((issue) => `${label} file does not match its schema at ${issue.field || "(root)"}: ${issue.message}`);
}

function insideRepository(folder: string): boolean {
  const from = relative(resolve("."), resolve(folder));
  return from === "" || (!from.startsWith("..") && !isAbsolute(from));
}

function pinnedBicep(): string {
  return (JSON.parse(readFileSync("infra/tooling.json", "utf8")) as { bicep: string }).bicep;
}

/** The refusals of contracts/commands.md section 2 that need only the inputs. Empty means the inputs can be described. */
function inputProblems(args: DescribeArgs, profile: JsonObject, references: References, artefacts: JsonValue): string[] {
  const unit = targetUnit(profile, args.target);
  if (!unit) return [args.target === MOCK_HUB_TARGET ? "This profile has no mock hub to describe." : `Unknown target: no environment is named ${args.target}.`];

  const problems = schemaErrors("artefacts", args.target === MOCK_HUB_TARGET ? ARTEFACT_SCHEMAS.hub : ARTEFACT_SCHEMAS.environment, artefacts);
  const environmentNames = (profile.environments as JsonObject[]).map((environment) => environment.name);
  for (const name of references.importedCertificates ?? []) {
    if (!environmentNames.includes(name)) problems.push(`importedCertificates names ${name}, which is not an environment in the profile.`);
  }
  if (args.target === MOCK_HUB_TARGET) {
    const identities = servedComponentIdentities(profile);
    for (const key of Object.keys(references.componentPrincipals ?? {})) {
      if (!identities.includes(key)) problems.push(`componentPrincipals names ${key}, which is not a component identity of a served environment.`);
    }
  }
  const tenant = profile.tenant as string;
  for (const name of referencesIn([tenant, unit])) {
    if (references.values[name] === undefined) problems.push(`The reference ${name} has no value in the references file.`);
  }
  return problems;
}

/** Runs the describe step. It computes everything first and writes only when nothing was refused. */
export function describeHosting(args: DescribeArgs, toolchain: Toolchain = realToolchain): DescribeOutcome {
  const check = checkProfileFile(args.profilePath);
  if (check.result !== "accepted") {
    return { exitCode: 1, lines: formatText(check).trimEnd().split("\n"), errors: ["REFUSED: the profile is not accepted, so nothing was described."] };
  }
  const profile = JSON.parse(readFileSync(args.profilePath, "utf8")) as JsonObject;

  if (args.outFolder !== undefined && insideRepository(args.outFolder)) {
    return refuse("--out is inside the repository; a description holds real identifiers and must be written outside it.");
  }
  if (args.target === MOCK_HUB_TARGET && profile.kind === "client") {
    return refuse("A client profile has no mock hub (simulation stays in UST's own environments).");
  }

  const referencesRead = readJson(args.referencesPath, LIMITS.references, "references");
  const artefactsRead = readJson(args.artefactsPath, LIMITS.artefacts, "artefacts");
  if ("error" in referencesRead || "error" in artefactsRead) {
    return refuse(...[referencesRead, artefactsRead].flatMap((read) => ("error" in read ? [read.error] : [])));
  }
  const referenceIssues = schemaErrors("references", JSON.parse(readFileSync(REFERENCES_SCHEMA, "utf8")) as object, referencesRead.value);
  if (referenceIssues.length > 0) return refuse(...referenceIssues);

  const references = referencesRead.value as unknown as References;
  const problems = inputProblems(args, profile, references, artefactsRead.value);
  if (problems.length > 0) return refuse(...problems);

  const found = toolchain.bicepVersion();
  const pinned = pinnedBicep();
  if (found !== pinned) {
    return {
      exitCode: 3,
      lines: [],
      errors: [`The Bicep CLI ${found ? `is version ${found}` : "is missing"}; this step needs the pinned version ${pinned} (infra/tooling.json). A person installs it; this step never downloads it.`],
    };
  }

  const built = buildParameters({ profile, references, artefacts: artefactsRead.value as JsonObject, target: args.target, recovery: args.recovery });
  const entryTemplate = args.target === MOCK_HUB_TARGET ? "infra/mock-hub.bicep" : "infra/environment.bicep";
  const template = toolchain.compile(entryTemplate);

  const folder = args.outFolder ?? mkdtempSync(join(tmpdir(), "srih-hosting-"));
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "template.json"), template);
  const parameters = Object.fromEntries(Object.entries(built.parameters).map(([name, value]) => [name, { value }]));
  const file = { $schema: "https://schema.management.azure.com/schemas/2019-04-01/deploymentParameters.json#", contentVersion: "1.0.0.0", parameters };
  writeFileSync(join(folder, "parameters.json"), JSON.stringify(file, null, 2) + "\n");

  return { exitCode: 0, lines: [...built.pending, `HOSTING DESCRIPTION WRITTEN: ${folder}`], errors: [], folder };
}

const VALUE_OPTIONS = ["--profile", "--target", "--references", "--artefacts", "--out"];

/** Reads the command line. Returns undefined for a usage error: an unknown option, or a value or required option missing. */
export function parseDescribeArgs(argv: string[]): DescribeArgs | undefined {
  const given: { [option: string]: string } = {};
  let recovery = false;
  for (let index = 0; index < argv.length; index++) {
    const option = argv[index];
    if (option === "--recovery") recovery = true;
    else if (VALUE_OPTIONS.includes(option) && argv[index + 1] !== undefined && !argv[index + 1].startsWith("--")) given[option] = argv[++index];
    else return undefined;
  }
  const required = ["--profile", "--target", "--references", "--artefacts"];
  if (required.some((option) => given[option] === undefined)) return undefined;
  return { profilePath: given["--profile"], target: given["--target"], referencesPath: given["--references"], artefactsPath: given["--artefacts"], recovery, outFolder: given["--out"] };
}

/** Runs the command and returns its exit code. */
export function runDescribe(argv: string[]): number {
  const args = parseDescribeArgs(argv);
  if (!args) {
    process.stderr.write(USAGE);
    return 64;
  }
  const outcome = describeHosting(args);
  if (outcome.lines.length > 0) process.stdout.write(outcome.lines.join("\n") + "\n");
  if (outcome.errors.length > 0) process.stderr.write(outcome.errors.join("\n") + "\n");
  return outcome.exitCode;
}

if (process.argv[1]?.endsWith("describe-hosting.ts")) {
  process.exit(runDescribe(process.argv.slice(2)));
}
