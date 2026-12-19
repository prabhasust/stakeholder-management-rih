// F-042 T029 (T-RATE-01; FR-021, NFR-PERF-10, SIM-CON-05): each wider-backend connector keeps a user to half of its request limit.
// With a limit of 4 a minute, a user gets 2: the third call for that user is held back with `throttled` and is never sent, so the
// mock's request log does not change; another user is not affected. The started system and every other test use the default limit.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ConnectorResult } from "../../connectors/shared/result";
import { seededUsers } from "../../data/synthetic/seeded-users";
import type { WiderGuardOptions } from "../../connectors/shared/wider-guard";
import { databaseConnectorFor } from "../helpers/database-connector-harness";
import { reportingConnectorFor } from "../helpers/reporting-connector-harness";
import { contextFor, warehouseConnectorFor } from "../helpers/wider-backend-harness";
import { callWider, someSeededPerson, startDatabaseMock, startReportingMock, startWarehouseMock, type WiderTarget } from "../helpers/wider-mock-harness";

const LIMIT: WiderGuardOptions = { requestLimit: { requests: 4, unit: "minute" } };

interface Started { target: WiderTarget; close(): Promise<void> }
interface Subject {
  name: string;
  start(): Promise<Started>;
  /** A reader for one connector; each call is made as the person given. */
  reader(started: Started): (person: string) => Promise<ConnectorResult<unknown>>;
}

const subjects: Subject[] = [
  { name: "CON-24 warehouse", start: () => startWarehouseMock(), reader: (s) => { const { connector } = warehouseConnectorFor(s as never, { guard: LIMIT }); return (person) => connector.readLoadStatus(contextFor(s.target, { person }), "LOAD-RATE"); } },
  { name: "CON-25 reference database", start: () => startDatabaseMock(), reader: (s) => { const { connector } = databaseConnectorFor(s as never, { guard: LIMIT }); return (person) => connector.readReferencePage(contextFor(s.target, { person }), { table: "sites" }); } },
  { name: "CON-26 reporting tool", start: () => startReportingMock(), reader: (s) => { const { connector } = reportingConnectorFor(s as never, { guard: LIMIT }); return (person) => connector.readReportStatus(contextFor(s.target, { person }), "RPT-EXEC-001"); } },
];

const requestCount = async (target: WiderTarget): Promise<number> => ((await callWider(target, "GET", "/_srih/status")).json.requests as unknown[]).length;

describe.each(subjects)("T-RATE-01 $name", (subject) => {
  let started: Started;
  beforeAll(async () => { started = await subject.start(); });
  afterAll(async () => { await started.close(); });

  it("holds back the third call for a user without sending it, and leaves another user alone", async () => {
    const read = subject.reader(started);
    const first = someSeededPerson();
    await read(first);
    await read(first);
    const before = await requestCount(started.target);
    const held = await read(first);
    expect(held.status === "failure" && held.error).toMatchObject({ category: "throttled", retryable: true });
    expect(held.status === "failure" && held.error.retryAfterMilliseconds).toBeGreaterThan(0);
    expect(await requestCount(started.target)).toBe(before);
    // Another person has a window of their own.
    const other = seededUsers().filter((user) => user.roles.length > 0 && user.hubUserId !== first)[0].hubUserId;
    const answer = await read(other);
    expect(answer.status === "failure" && answer.error.category).not.toBe("throttled");
    expect(await requestCount(started.target)).toBe(before + 1);
  });
});
