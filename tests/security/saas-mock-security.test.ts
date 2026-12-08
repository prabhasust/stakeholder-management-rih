// F-041 T008: T-MCK-03 and T-ID-02 (FR-019; SIM-MCK-10, SIM-MCK-13, Q8, rules SM-02, SM-04 and SM-05): what the SaaS
// mock never returns or accepts. The mock's rules are early warning, never proof of the product's own.
import { afterEach, describe, expect, it } from "vitest";
import { issueMockCredential } from "../../mocks/shared/persona";
import { seedFolderWith, startSaasMock, TEST_SERVICE_KEY, type SaasMockHarness } from "../helpers/saas-mock-harness";
import { seedPlants, seedRecords, type SaasSeedItem } from "../helpers/saas-seed-file";

let harness: SaasMockHarness | undefined;

afterEach(async () => {
  await harness?.close();
  harness = undefined;
});

const subjectsOf = (body: unknown): string[] => (body as { records: Array<{ subject: string }> }).records.map((record) => record.subject);

describe("T-MCK-03 the mock keeps back what the service identity may not see", () => {
  it("returns no filter plant, and refuses an offer that matches a plant title", async () => {
    harness = await startSaasMock();

    const subjects = subjectsOf((await harness.readPage()).json());

    expect(subjects).toHaveLength(seedRecords().length);
    for (const plant of seedPlants()) {
      expect(subjects).not.toContain(plant.mockSeedForm.title);
      expect((await harness.offer({ subject: plant.mockSeedForm.title })).status).toBe(403);
    }
    expect(harness.mock.offeredRecords(harness.runId)).toEqual([]);
  });

  it("applies each rule on its own", async () => {
    // Four copies of one record, each different in a single way.
    const variants: Array<[string, Partial<SaasSeedItem>]> = [
      ["Ring-fenced scope", { scope: "retail-facing" }],
      ["Restricted sensitivity", { sensitivity: "restricted" }],
      ["Outside the identity's scopes", { scope: "hub-wide" }],
      ["Opinion class", { dataClass: "opinion" }],
    ];
    const seedsFolder = seedFolderWith((seed) => {
      const normal = seed.records[0]!;
      variants.forEach(([title, change], index) => seed.records.push({
        ...structuredClone(normal), ...change, itemId: `COM-9${index}0`,
        mockSeedForm: { ...normal.mockSeedForm, title, productId: `SAAS-REC-8${index}0` },
        realInterfaceForm: { ...normal.realInterfaceForm, subject: title, id: `SAAS-REC-8${index}0` },
      }));
    });
    harness = await startSaasMock({ seedsFolder, serviceIdentityScopes: ["network", "retail-facing"], ringFencedScopes: ["retail-facing"] });

    const subjects = subjectsOf((await harness.readPage()).json());

    for (const [title] of variants) expect(subjects).not.toContain(title);
    expect(subjects).toContain(seedRecords()[0]!.mockSeedForm.title);
    expect((await harness.offer({ subject: "Ring-fenced scope" })).status).toBe(403);
  });
});

describe("T-MCK-05 the received record shows all that arrived (T055, FR-019)", () => {
  it("keeps the query values of a call, refused or not", async () => {
    harness = await startSaasMock();

    await harness.readPage("changedSince=2000-01-01T00:00:00Z&pageSize=1&note=left-the-hub");
    await harness.call("/saas/records?note=also-left", { headers: {} });

    expect(harness.mock.receivedCalls(harness.runId).map((call) => [call.status, call.query])).toEqual([
      [200, [["changedSince", "2000-01-01T00:00:00Z"], ["pageSize", "1"], ["note", "left-the-hub"]]],
      [401, [["note", "also-left"]]],
    ]);
  });

  it.each([
    ["too large", { subject: "x".repeat(20_000), marker: "left-the-hub" }, 413],
    ["not an object", ["left-the-hub"], 400],
    ["not an object either", "left-the-hub", 400],
  ])("keeps the content of a body that is %s", async (_case, body, status) => {
    harness = await startSaasMock();

    const reply = await harness.offer(body as Record<string, unknown>);

    expect(reply.status).toBe(status);
    const [call] = harness.mock.receivedCalls(harness.runId);
    expect(call).toMatchObject({ status, fields: {}, unreadBody: JSON.stringify(body) });
  });
});

describe("T-ID-02 only the service key is accepted", () => {
  it("answers 401 to every other credential, and records each call", async () => {
    harness = await startSaasMock();
    const refusedCredentials: Array<Record<string, string>> = [
      {},
      { "x-api-key": "test-only-wrong-key" },
      { authorization: "Bearer test-only-user-token" },
      { authorization: "Bearer test-only-user-token", "x-api-key": TEST_SERVICE_KEY },
      { authorization: `Bearer ${issueMockCredential("MOCK-TEST-PERSONA", harness.runId).credential}` },
    ];

    for (const headers of refusedCredentials) {
      const reply = await harness.call("/saas/records?changedSince=2000-01-01T00:00:00Z", { headers });
      expect(reply.status).toBe(401);
    }

    expect(harness.mock.receivedCalls(harness.runId).map((call) => call.status)).toEqual([401, 401, 401, 401, 401]);
  });
});
