import { afterAll, beforeAll, it, vi } from "vitest";
import { callBackend } from "../tests/helpers/record-doors";
import { startSystem, type StartedSystem } from "../tests/helpers/started-system";
import { keyUser } from "../tests/support/data-quality-key";
import { sweepProfilePath } from "../tests/support/register-doors";

vi.setConfig({ testTimeout: 120_000 });
let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

it("actions", async () => {
  const out: string[] = [];
  for (const [alias, list] of [["leadA", "reviews-due"], ["networkSteward", "unverified"]] as const) {
    const reply = await callBackend(system, await system.tokenFor(keyUser(alias)), "GET", `/api/v1/data-quality/lists/${list}?view=all&pageSize=100`);
    for (const item of reply.body.items as Array<Record<string, unknown>>) out.push(`${alias} ${list} ${item.recordType} ${JSON.stringify(item.actions)} owner=${JSON.stringify(item.primaryOwner ?? item.owner ?? null)}`);
  }
  console.log(out.join("\n"));
});
