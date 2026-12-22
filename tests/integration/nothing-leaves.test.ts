// T079: nothing is addressed outside the business, and no code path exists that could (FR-007, NFR-001, SC-003, IT-127, T-11, TS-17).
// F-012 proves its own part of IT-127; the whole check is F-036.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { runNow } from "../support/background-helpers";

const DECLARED_NAMES = new Set(["x-ms-client-request-id", "x-ms-client-tracking-id", "api-version", "$top", "$skiptoken"]);
// F-006 adds `access-decision-source.ts` (its plan, contracts/access-model-port.md section 6): the job-action decision.
// It reads the access settings and writes the access log inside the client environment; the scan below still checks
// its adapter makes no outbound call of its own.
const PORT_FILES = [
  // F-021 adds `commitment-reminder-source.ts`, the reminder check's read-only port (it sends nothing).
  "access-decision-source.ts", "audit-log.ts", "caller-verifier.ts", "clock.ts", "commitment-reminder-source.ts", "elevation-check.ts", "flow-runner.ts",
  // F-032 adds `notification-delivery.ts` (plan section 3 and P4): the notification-send job's ports. Its sender reaches
  // Teams only through CON-04 (no direct call, NFR-INT-06), so the port is approved.
  "hub-user-directory.ts", "notification-delivery.ts", "notification-sink.ts", "run-history-store.ts", "support-alert-sink.ts", "work-item-store.ts",
];

function sourcesUnder(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = `${directory}/${name}`;
    if (statSync(path).isDirectory()) return sourcesUnder(path);
    return path.endsWith(".ts") ? [path] : [];
  });
}

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("nothing leaves on its own", () => {
  it("leaves the flows mock log with only declared names and counts each outside attempt as a refusal", async () => {
    harness = await startServiceHarness({
      hubUsers: ["inside.person@example.test"],
      items: () => [
        { itemKey: "item-1", recipients: ["inside.person@example.test", "outside.one@example.test"] },
        { itemKey: "item-2", recipients: ["outside.two@example.test", "outside.three@example.test"] },
      ],
    });
    const run = await runNow(harness);

    const log = harness.flows?.mock.manager.status(harness.flows.runId)?.requestLog ?? [];
    expect(log.length).toBeGreaterThan(0);
    for (const entry of log) {
      for (const name of entry.fieldNames) expect(DECLARED_NAMES.has(name), `${name} is not a declared name`).toBe(true);
      expect(entry.outcome).not.toMatch(/:(400|403)$/);
    }
    expect(run.refusedRecipientCount).toBe(3);
    expect(JSON.stringify(harness.notifications.delivered)).not.toContain("outside.");
  });

  // F-032 (plan section 3 and P4): the thirteenth port, `notification-delivery.ts`, is the notification-send job's. Its only
  // sender is the Teams connector, CON-04, so nothing here sends outside the client.
  it("has exactly the thirteen ports and no port or adapter that sends outside the client", () => {
    expect(readdirSync("services/background/src/domain/ports").sort()).toEqual(PORT_FILES);

    const sources = [...sourcesUnder("services"), ...sourcesUnder("connectors")];
    expect(sources.length).toBeGreaterThan(20);
    for (const path of sources) {
      const text = readFileSync(path, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
      expect(text, `${path} reaches a mail or message sender`).not.toMatch(/nodemailer|\bsmtp\b|sendMail|twilio|sendgrid|mailto:|graph\.microsoft\.com/i);
      // Only the background service must make no outbound call of its own. The backend-for-frontend reads the identity
      // service's keys in services/bff/src/auth/fetch-json.ts; tests/integration/bff-outbound-calls.test.ts holds that to
      // the identity addresses in the environment profile.
      if (path.startsWith("services/background/")) {
        expect(text, `${path} makes its own outbound call`).not.toMatch(/\bfetch\(|node:https|http\.request|net\.connect|node:dns/);
      }
    }
  });

  it("gives the notification-send adapter one way out, the Teams connector (CON-04)", () => {
    const text = readFileSync("services/background/src/adapters/teams-sender.ts", "utf8").replace(/\/\/.*$/gm, "");
    // Every import that leaves the service goes into connectors/teams, and into no other connector.
    const connectorImports = [...text.matchAll(/from "([^"]*connectors\/[^"]*)"/g)].map((match) => match[1]);
    expect(connectorImports.length).toBeGreaterThan(0);
    for (const path of connectorImports) expect(path, `${path} is not the Teams connector`).toMatch(/connectors\/teams\//);
    // It makes no call of its own and names no address: the connector holds the address, the limits and the refusals.
    expect(text).not.toMatch(/\bfetch\(|node:https|http\.request|net\.connect|node:dns|https?:\/\//);
  });
});
