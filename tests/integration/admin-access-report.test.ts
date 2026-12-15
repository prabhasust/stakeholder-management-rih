// F-034 T036 (T-AREP-02, -04; FR-035, US9-s2, s4, SC-011): F-008's access report on a started system, as the compliance reviewer
// and as everyone else. The entries for each period of the administration answer key are checked in order, page by page; a
// refused period gives F-008's own words; any other user calling F-008's door directly gets 403, one queued `access.denied`
// event and no F-006 log entry. Written before the loader that puts the pack's inputs in the store (T037), so it fails first.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { weekStartOf } from "../../packages/canonical-model/weeks";
import { elevationRequestIdOf } from "../../scripts/elevation-seed";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminKey, usersWithRole } from "../support/admin-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface KeyPeriod { fromOffsetMinutes: number; toOffsetMinutes: number; expectedRequestIds: string[]; expectedRefusal?: "outside_retention" | "from_after_to" }
const periods = () => adminKey().accessReportPeriods as KeyPeriod[];
const MILLISECONDS_PER_MINUTE = 60_000;
const PAGE_SIZE = 10;

/** An offset from 00:00 UTC on the run week's Monday, as F-008's route takes it (a date and time). */
const at = (offsetMinutes: number): string => new Date(Date.parse(`${weekStartOf(new Date())}T00:00:00Z`) + offsetMinutes * MILLISECONDS_PER_MINUTE).toISOString();

async function reportAs(userId: string, query: string, requestId = randomUUID()) {
  const token = await system.tokenFor(userId);
  return sendRequest(system.certificate, `${system.addresses.backend}/bff/v1/security/access-report?${query}`, {
    // F-008's door names a request by `X-Correlation-Id` (the web app sends its request id there for `/bff/` paths, CR-07).
    headers: { authorization: `Bearer ${token}`, "x-request-id": requestId, "x-correlation-id": requestId },
  });
}
const reviewer = () => usersWithRole("compliance_reviewer")[0];

/** Every page of one period, oldest first, following the page tokens. */
async function allEntries(period: KeyPeriod): Promise<string[]> {
  const ids: string[] = [];
  let pageToken: string | undefined;
  for (let page = 0; page < 20; page += 1) {
    const query = `from=${encodeURIComponent(at(period.fromOffsetMinutes))}&to=${encodeURIComponent(at(period.toOffsetMinutes))}&pageSize=${PAGE_SIZE}${pageToken === undefined ? "" : `&pageToken=${encodeURIComponent(pageToken)}`}`;
    const reply = await reportAs(reviewer(), query);
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    ids.push(...reply.json().entries.map((entry: { requestId: string }) => entry.requestId));
    pageToken = reply.json().nextPageToken;
    if (pageToken === undefined) return ids;
  }
  throw new Error("The report has more pages than the test follows.");
}

describe("T-AREP-02 each period of the answer key", () => {
  const shown = () => periods().filter((period) => period.expectedRefusal === undefined);

  it("us9_s2 there are periods to check, with entries and without", () => {
    expect(shown().some((period) => period.expectedRequestIds.length > PAGE_SIZE)).toBe(true);
    expect(shown().some((period) => period.expectedRequestIds.length === 0)).toBe(true);
  });

  it.each([0, 1, 2])("us9_s2 period %i shows the expected requests, oldest first, page by page", async (index) => {
    const period = shown()[index];
    // The key lists the inputs in input order; each later input was submitted earlier, so oldest first is the reverse.
    const expected = period.expectedRequestIds.map(elevationRequestIdOf).reverse();
    expect(await allEntries(period)).toEqual(expected);
  });

  it("us9_s2 a period that starts after it ends is 400 with F-008's own title", async () => {
    const period = periods().find((candidate) => candidate.expectedRefusal === "from_after_to")!;
    const reply = await reportAs(reviewer(), `from=${encodeURIComponent(at(period.fromOffsetMinutes))}&to=${encodeURIComponent(at(period.toOffsetMinutes))}`);
    expect([reply.status, reply.json().title]).toEqual([400, "from must not be after to"]);
  });

  it("us9_s3 a period outside the retention period is 400 with F-008's own title", async () => {
    const period = periods().find((candidate) => candidate.expectedRefusal === "outside_retention")!;
    const reply = await reportAs(reviewer(), `from=${encodeURIComponent(at(period.fromOffsetMinutes))}&to=${encodeURIComponent(at(period.toOffsetMinutes))}`);
    expect([reply.status, reply.json().title]).toEqual([400, "The period starts before the retention period"]);
  });
});

describe("T-AREP-04 anyone else calling F-008's door directly", () => {
  it("us9_s4 is refused 403, with one queued access.denied event and no F-006 log entry", async () => {
    // A user with no hub role has no role claim to refuse and is not signed in at all (401), so only users who hold a role are asked.
    const others = adminKey().seededUsers.filter((user) => user.roles.length > 0 && !user.roles.includes("compliance_reviewer"));
    expect(others.length).toBeGreaterThan(1);
    for (const user of others) {
      const requestId = randomUUID();
      const logBefore = system.records.accessLogRows().length;
      const reply = await reportAs(user.hubUserId, `from=${encodeURIComponent(at(-3500))}&to=${encodeURIComponent(at(-2800))}`, requestId);
      expect(reply.status, `${user.hubUserId} ${user.roles.join()} ${reply.text.slice(0, 120)}`).toBe(403);
      const denied = (await system.hubSecurityEvents()).filter((event) => event.type === "access.denied" && event.detail?.includes(`requestId=${requestId}`));
      expect(denied, user.roles.join()).toHaveLength(1);
      // F-008's door writes no F-006 entry for a refusal: stated as not met in the plan (data-model section 10).
      expect(system.records.accessLogRows().length).toBe(logBefore);
      expect(reply.text).not.toContain("ELEV-IN");
    }
  });
});
