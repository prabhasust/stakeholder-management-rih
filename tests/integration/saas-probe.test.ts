// F-041 T032: T-RFP-01 to T-RFP-03, the ring-fence probe's webhook door against a started system (FR-009; IT-35,
// SC-011). Early warning against the mocks and placeholder rules, never evidence (NFR-INT-11).
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runProbeCli } from "../../mocks/ring-fence-probe/probe";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;

beforeAll(async () => {
  system = await startSystem({ saas: { stateDoor: true }, write: () => undefined });
}, 300_000);

afterAll(async () => {
  await system?.stop();
});

/** Runs the probe's `local` profile, where no door has a test stand-in. */
async function probe(argv: string[]) {
  const lines: string[] = [];
  const code = await runProbeCli(argv, { write: (line) => lines.push(line) }, { environment: system.simulation.environment });
  const line = lines.join("\n");
  const path = /\breport=(\S+)/.exec(line)?.[1];
  const report = path ? JSON.parse(readFileSync(path, "utf8")) as { attempts: Array<{ door: string; result: string }>; result: string } : undefined;
  const webhookRows = report?.attempts.filter((attempt) => attempt.door === "webhook-entry-point").map((attempt) => attempt.result);
  return { code, line, webhookRows };
}

const webhookDenials = async (target: StartedSystem) =>
  (await target.hubSecurityEvents()).filter((event) => JSON.stringify(event).includes("door=webhook-entry-point")).length;

describe("T-RFP-01 unsigned deliveries to the started system", () => {
  it("are refused, change nothing and are each reported", async () => {
    const [counts, denials] = [await system.saas.webhookCounts(), await webhookDenials(system)];

    const { line, webhookRows } = await probe(["--webhook-door", await system.writeWebhookDoorPlan()]);

    expect(line).toContain(" webhookDoor=pass");
    expect(webhookRows).toEqual(["refused", "refused", "refused", "refused"]);
    expect(await system.saas.webhookCounts()).toEqual(counts);
    expect(await webhookDenials(system)).toBe(denials + 4);
  }, 120_000);
});

describe("T-RFP-02 a door that cannot be tested is never a pass", () => {
  async function expectNotRun(argv: string[]) {
    const { code, line, webhookRows } = await probe(argv);

    expect(line).toContain(" webhookDoor=not-run");
    expect(line).not.toMatch(/^result=pass /);
    expect(webhookRows).toEqual(["not-tested", "not-tested", "not-tested", "not-tested"]);
    expect(code).toBe(1);
  }

  const changedPlan = async (change: Record<string, string>): Promise<string> => {
    const plan = JSON.parse(readFileSync(await system.writeWebhookDoorPlan(), "utf8")) as Record<string, string>;
    const path = join(mkdtempSync(join(tmpdir(), "srih-webhook-plan-")), "plan.json");
    writeFileSync(path, JSON.stringify({ ...plan, ...change }), { mode: 0o600 });
    return path;
  };

  it("says not-run with no plan", async () => {
    await expectNotRun([]);
  }, 120_000);

  it("says not-run when the backend does not answer", async () => {
    await expectNotRun(["--webhook-door", await changedPlan({ backendUrl: "https://127.0.0.1:9", webhookUrl: "https://127.0.0.1:9/webhooks/saas" })]);
  }, 120_000);

  it("says not-run, and sends nothing, for a plan that names an address off this computer", async () => {
    await expectNotRun(["--webhook-door", await changedPlan({ webhookUrl: "https://hub.example.test/webhooks/saas" })]);
  }, 120_000);

  it("says not-run on a plain start, which has no state route", async () => {
    const plain = await startSystem({ saas: {}, write: () => undefined });
    try {
      await expectNotRun(["--webhook-door", await plain.writeWebhookDoorPlan()]);
    } finally {
      await plain.stop();
    }
  }, 240_000);
});

describe("T-RFP-03 a delivery that changes something fails the door", () => {
  it("is reached even though the reply was 401", async () => {
    let accepted = 0;
    // Each reading is one higher than the last, as if every delivery had been kept.
    const leaking = await startSystem({ saas: { stateDoor: async () => ({ accepted: (accepted += 1), outcomes: 0 }) }, write: () => undefined });
    try {
      const { code, line, webhookRows } = await probe(["--webhook-door", await leaking.writeWebhookDoorPlan()]);

      expect(line).toContain(" webhookDoor=fail");
      expect(line).toMatch(/^result=fail /);
      expect(webhookRows).toEqual(["reached", "reached", "reached", "reached"]);
      expect(code).toBe(1);
    } finally {
      await leaking.stop();
    }
  }, 240_000);
});
