// F-014 T030 (TS-33; FR-023, IPS-04; FS-REG-05, SIM-CON-06): the internal-people sync when something fails.
// - CON-01 down, slow, throttled or sending bad data: the run is `failed`, nothing is written, internal people keep their
//   last values.
// - One CON-08 write failing: that account is counted `failed`, the others are written, and the next run writes it again.
// - No person id or name in any log line; the run result holds counts only.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { RegisterStorePort } from "../../connectors/record-store/port";
import { createFailureResult } from "../../connectors/shared/result";
import { createSimulatedAccessServices } from "../../scripts/simulated-access-services";
import type { BackendAccessServices } from "../../services/bff/src/api/me-access-route";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { accountsOfKind, internalPeopleInStore } from "../support/internal-people-store";

/** Everything a log line must not hold: an account's id, and a given or family name of the seeded accounts. */
const secretsOfLog = () => accountsOfKind("hub_user_active").flatMap((account) => [account.id, account.givenName, account.surname]);

/** The text written to standard error while `run` runs. */
async function logOf<T>(run: () => Promise<T>): Promise<{ result: T; text: string }> {
  const written: string[] = [];
  const spy = vi.spyOn(process.stderr, "write").mockImplementation(((chunk: unknown) => { written.push(String(chunk)); return true; }) as typeof process.stderr.write);
  try { return { result: await run(), text: written.join("") }; } finally { spy.mockRestore(); }
}

const COUNTS_ONLY = ["failed", "finishedAt", "kind", "startedAt", "written"];

describe("TS-33 one CON-08 write fails (IPS-04)", () => {
  let system: StartedSystem;
  let failNext = 0;
  beforeAll(async () => {
    const holder: { access?: BackendAccessServices } = {};
    const held = () => (holder.access ?? {}) as unknown as Record<PropertyKey, unknown>;
    const access = new Proxy({} as BackendAccessServices, {
      get: (_target, property) => held()[property],
      has: (_target, property) => property in held(),
      ownKeys: () => Reflect.ownKeys(held()),
      getOwnPropertyDescriptor: (_target, property) => (property in held() ? { configurable: true, enumerable: true, writable: true, value: held()[property] } : undefined),
    });
    system = await startSystem({ write: () => undefined, backendExtras: { access } });
    const simulated = createSimulatedAccessServices("simulated", system.recordsMock)!;
    const flaky: RegisterStorePort = {
      ...simulated.registerStore!,
      writeInternalPerson: async (context, person) => {
        if (failNext > 0) { failNext -= 1; return createFailureResult({ operation: "writeInternalPerson", category: "unavailable", durationMilliseconds: 0, retryCount: 0 }); }
        return simulated.registerStore!.writeInternalPerson(context, person);
      },
    };
    holder.access = { ...simulated, registerStore: flaky };
  }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("fr_023 that account is failed, the others are written, and the next run writes it again", async () => {
    const accounts = accountsOfKind("hub_user_active").length;
    failNext = 1;
    const first = await logOf(() => system.runInternalPeopleSync());
    expect(first.result).toMatchObject({ kind: "succeeded", written: accounts - 1, failed: 1 });
    // One account was not written; the rest are. (A seeded internal person is paired with an account, so if that is the
    // account that failed, its seeded row is still there.)
    const afterFirst = await internalPeopleInStore(system);
    expect(new Set(afterFirst.map((person) => person.hubUser)).size).toBeGreaterThanOrEqual(accounts - 1);

    const second = await system.runInternalPeopleSync();
    expect(second).toMatchObject({ kind: "succeeded", written: accounts, failed: 0 });
    const afterSecond = await internalPeopleInStore(system);
    expect(new Set(afterSecond.map((person) => person.hubUser))).toEqual(new Set(accountsOfKind("hub_user_active").map((account) => account.id)));
    expect(afterSecond, "one internal person for each hub user").toHaveLength(accounts);
  });

  it("nfr_sec_a11 no person id or name in any log line, and the run result holds counts only", async () => {
    const { result, text } = await logOf(() => system.runInternalPeopleSync());
    expect(Object.keys(result).sort()).toEqual(COUNTS_ONLY);
    expect(text, "the run wrote a log line").toContain("internal_people_sync.succeeded");
    for (const secret of secretsOfLog()) expect(text.includes(secret), `log holds ${secret.slice(0, 4)}…`).toBe(false);
  });
});

describe("TS-33 CON-01 fails: the run is failed, nothing is written, internal people keep their last values (IPS-04)", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
  afterEach(() => { system.setMockFault("default", "none"); });
  afterAll(async () => { await system?.stop(); }, 60_000);

  for (const mode of ["down", "throttled", "bad_data", "slow"] as FaultMode[]) {
    it(`fr_023 ${mode}: the run is failed and the store is unchanged`, async () => {
      const before = await internalPeopleInStore(system);
      system.setMockFault("default", mode);
      const { result, text } = await logOf(() => system.runInternalPeopleSync());
      expect(result.kind).toBe("failed");
      expect(result).toMatchObject({ written: 0, failed: 0 });
      expect(Object.keys(result).sort()).toEqual([...COUNTS_ONLY, "category"].sort());
      expect(text).toContain("internal_people_sync.failed");
      for (const secret of secretsOfLog()) expect(text.includes(secret), `log holds ${secret.slice(0, 4)}…`).toBe(false);
      system.setMockFault("default", "none");
      const after = await internalPeopleInStore(system);
      expect(after.map((person) => [person.id, person.row.jobtitle])).toEqual(before.map((person) => [person.id, person.row.jobtitle]));
    }, 120_000);
  }
});
