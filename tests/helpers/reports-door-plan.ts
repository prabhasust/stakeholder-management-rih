// F-027 T077: writes the plan `npm run probe -- --reports-door <plan>` runs the reports door from: the started backend,
// the local certificate, a token for each Retail-facing seeded user and the words of the Network records they must never
// be given. Only test code may read the seeds for those words (F-013 FR-042). Mode 0600: the plan holds bearer tokens.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ReportsDoorPlan } from "../../mocks/ring-fence-probe/reports-door-run";
import { seededReportRecords } from "../support/reports-key-records";
import type { StartedSystem } from "./started-system";

/** Seeded users of the Retail-facing scope only; the data steward among them holds the export right. */
export const retailUsers = () => (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as {
  seededHubUsers: Array<{ hubUserId: string; roles: string[]; scopes: string[] }>;
}).seededHubUsers.filter((user) => user.scopes.join() === "retail-facing");

/** Ids, names and titles of the Network records that no record of another scope shares. */
export function networkPhrases(): string[] {
  const records = [...seededReportRecords().values()];
  const wordsOf = (record: (typeof records)[number]) => [record.form.name, record.form.srih_subject, record.form.srih_title]
    .filter((value): value is string => typeof value === "string" && value.length > 10);
  const shared = new Set(records.filter((record) => record.scope !== "network").flatMap(wordsOf));
  return records.filter((record) => record.scope === "network").flatMap((record) => [record.id, ...wordsOf(record).filter((word) => !shared.has(word))]);
}

/** Writes the plan and returns its path. `phrases` is given only by the test that needs the probe to find a leak. */
export async function writeReportsDoorPlan(system: StartedSystem, phrases: string[] = networkPhrases()): Promise<string> {
  const users = await Promise.all(retailUsers().map(async ({ hubUserId }) => ({ user: hubUserId, token: await system.tokenFor(hubUserId) })));
  const folder = mkdtempSync(join(tmpdir(), "srih-reports-door-plan-"));
  const certificatePath = join(folder, "certificate.pem");
  writeFileSync(certificatePath, system.certificate);
  const plan: ReportsDoorPlan = { backendUrl: system.addresses.backend, certificatePath, users, phrases };
  const path = join(folder, "reports-door-plan.json");
  writeFileSync(path, JSON.stringify(plan), { mode: 0o600 });
  return path;
}
