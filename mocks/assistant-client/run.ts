// `npm run assistant-client -- --run <id> [--user <key>] [--describe]` (mock-specification.md, Commands).
// `--describe` prints the mock's description (SIM-MCK-17, T-MOCK-02). `--run` asks the hub's interface as the seeded users and
// writes the run record. It is started as the part `assistant-client` by `npm run start:local` (scripts/local-system), which
// builds the same mock; this command is for asking again from a terminal against a system that is already running.
//
// What `--run` needs, from the environment (a missing one is named; a value is never printed):
//   ASSISTANT_CLIENT_BFF_URL, ASSISTANT_CLIENT_IDENTITY_URL, ASSISTANT_CLIENT_IDENTITY_CREDENTIAL (the identity mock's run
//   credential), ASSISTANT_CLIENT_CERTIFICATE (path of the local certificate), and optionally ASSISTANT_CLIENT_IDENTITY_SEED
//   (the identity seed the system started with; the generated seed by default, which is only read here for sign-in names).
import { readFileSync } from "node:fs";
import { ASKING_USERS, createAssistantClientMock, type AskingUser } from "./client";
import { describeAssistantClientMock } from "./description";

const REQUIRED = ["ASSISTANT_CLIENT_BFF_URL", "ASSISTANT_CLIENT_IDENTITY_URL", "ASSISTANT_CLIENT_IDENTITY_CREDENTIAL", "ASSISTANT_CLIENT_CERTIFICATE"] as const;

/** The value after `--name`, or undefined. */
function optionOf(args: string[], name: string): string | undefined {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : undefined;
}

/** The sign-in name of a hub user in the identity seed file (read as plain JSON; the seed's review is the identity mock's concern). */
function signInNameReader(seedPath: string): (hubUserId: string) => string {
  const seed = JSON.parse(readFileSync(seedPath, "utf8")) as { records: Array<{ itemKind: string; mockSeedForm: { id?: string; userPrincipalName?: string } }> };
  return (hubUserId) => {
    const name = seed.records.find((item) => item.itemKind === "user" && item.mockSeedForm.id === hubUserId)?.mockSeedForm.userPrincipalName;
    if (name === undefined) throw new Error(`The identity seed has no account for ${hubUserId}.`);
    return name;
  };
}

async function main(args: string[]): Promise<number> {
  if (args.includes("--describe")) {
    process.stdout.write(`${JSON.stringify(describeAssistantClientMock(), null, 2)}\n`);
    return 0;
  }
  const runId = optionOf(args, "--run");
  if (runId === undefined) {
    process.stderr.write("Usage: npm run assistant-client -- --run <id> [--user <key>] [--describe]\n");
    return 1;
  }
  const missing = REQUIRED.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    process.stderr.write(`The assistant client needs these settings, which are not set: ${missing.join(", ")}.\n`);
    return 1;
  }
  const user = optionOf(args, "--user");
  if (user !== undefined && !(user in ASKING_USERS)) {
    process.stderr.write(`The user key must be one of: ${Object.keys(ASKING_USERS).join(", ")}.\n`);
    return 1;
  }
  const client = createAssistantClientMock({
    bffUrl: () => process.env.ASSISTANT_CLIENT_BFF_URL as string,
    identityUrl: () => process.env.ASSISTANT_CLIENT_IDENTITY_URL as string,
    controlCredential: () => process.env.ASSISTANT_CLIENT_IDENTITY_CREDENTIAL as string,
    certificate: readFileSync(process.env.ASSISTANT_CLIENT_CERTIFICATE as string),
    userPrincipalNameOf: signInNameReader(process.env.ASSISTANT_CLIENT_IDENTITY_SEED ?? "data/synthetic/seeds/sys-001.json"),
  });
  const path = client.startRun(runId);
  const items = client.items().filter((item) => user === undefined || item.askedBy === (user as AskingUser));
  for (const item of items) await client.askItem(item);
  process.stdout.write(`Asked ${items.length} questions. The run record is ${path}.\n`);
  return 0;
}

main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : "The assistant client stopped."}\n`);
  process.exitCode = 1;
});
