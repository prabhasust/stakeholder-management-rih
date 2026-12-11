// T069 (T-OFF-01): both public-source mocks start, and every mock read answers, while any connection to a host other
// than this computer is refused (FR-022, NFR-003, SIM-ENV-04, SIM-ENV-05). It follows `records-offline.test.ts`: the
// blocker of `tests/support/block-outbound-network.ts` is installed in this process, then the mocks run as usual.
// T043 and T046 add the connector reads to this file.
import { readFileSync, readdirSync } from "node:fs";
import { connect } from "node:net";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { blockOutboundNetwork } from "../support/block-outbound-network";
import {
  FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID, daysFromT, startPublicSources, type PublicSourcesHarness,
} from "../helpers/public-sources-harness";
import { connectFeeds, connectPortal, FEEDS_SOURCE_ID, PORTAL_SOURCE_ID } from "../helpers/public-sources-connectors";

const MOCK_FOLDERS = ["mocks/sys-013-public-feeds", "mocks/sys-023-consultation-portal"];

let unblock: (() => void) | undefined;
beforeEach(() => { unblock = blockOutboundNetwork(); });
afterEach(() => { unblock?.(); unblock = undefined; });

describe("T-OFF-01 the blocker is in force while the mocks run (NFR-003)", () => {
  it("refuses an address that is not this computer", () => {
    expect(() => connect({ host: "93.184.216.34", port: 443 })).toThrow(/blocked/);
  });
});

describe("T-OFF-01 the mocks answer with outbound connections refused (FR-022, SIM-ENV-04)", () => {
  let harness: PublicSourcesHarness;
  beforeAll(async () => { harness = await startPublicSources(); });
  afterAll(async () => { await harness.close(); });

  it("serves the three feeds reads and the portal receipt read on 127.0.0.1", async () => {
    expect(harness.feedsUrl).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    expect(harness.portalUrl).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);

    const feeds = harness.newRun("feeds");
    const reader = feeds.token(FEEDS_SERVICE_PERSONA_ID);
    const since = encodeURIComponent(daysFromT(-30).toISOString());
    const org = encodeURIComponent("City and Environment Directorate");
    for (const path of [`/directory/people?org=${org}&changedSince=${since}`, `/policy/items?since=${since}`, "/policy/consultations?status=open"]) {
      expect((await harness.call(feeds, "GET", path, reader)).status, path).toBe(200);
    }

    const portal = harness.newRun("portal");
    const receipt = await harness.call(portal, "GET", "/gov/submissions/RCPT-740001XX", portal.token(PORTAL_SERVICE_PERSONA_ID));
    expect(receipt.status).toBe(200);
  });
});

// T043: these cases check what is already built (the directory read, T039) and what T043 adds (the two other reads).
describe("T-OFF-01 the CON-15 connector reads its mock with outbound connections refused (FR-022, NFR-003)", () => {
  let harness: PublicSourcesHarness;
  beforeAll(async () => { harness = await startPublicSources(); });
  afterAll(async () => { await harness.close(); });

  it("fr_022 the directory read, the policy read and the open read each succeed", async () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));
    const since = daysFromT(-30).toISOString();
    const directoryStart = port.startPosition("directory", since, "City and Environment Directorate");
    const policyStart = port.startPosition("policy_items", since);
    if (directoryStart.status !== "success" || policyStart.status !== "success") throw new Error("startPosition failed");

    const directory = await port.readDirectoryChanges({ sourceId: FEEDS_SOURCE_ID }, directoryStart.value);
    const policy = await port.readPolicyItems({ sourceId: FEEDS_SOURCE_ID }, policyStart.value);
    const open = await port.readOpenConsultations({ sourceId: FEEDS_SOURCE_ID });

    expect([directory.status, policy.status, open.status]).toEqual(["success", "success", "success"]);
  });
});

// T046: the receipt read of CON-16 (new code, built in T046).
describe("T-OFF-01 the CON-16 connector reads its mock with outbound connections refused (FR-022, NFR-003)", () => {
  let harness: PublicSourcesHarness;
  beforeAll(async () => { harness = await startPublicSources(); });
  afterAll(async () => { await harness.close(); });

  it("fr_022 the receipt read of a seeded receipt succeeds", async () => {
    const { port } = await connectPortal(harness, harness.newRun("portal"));

    const receipt = await port.readSubmissionReceipt({ sourceId: PORTAL_SOURCE_ID }, "RCPT-740001XX");

    expect(receipt.status).toBe("success");
  });
});

describe("T-OFF-01 the mock code makes no outbound call (NFR-003)", () => {
  it("holds no HTTP client, socket connection or network address of another computer", () => {
    for (const folder of MOCK_FOLDERS) {
      for (const file of readdirSync(folder).filter((name) => name.endsWith(".ts"))) {
        const code = readFileSync(`${folder}/${file}`, "utf8");
        expect(code, `${folder}/${file}`).not.toMatch(/\bfetch\(|\.request\(|net\.connect|\bconnect\(|https?:\/\/(?!127\.0\.0\.1)[a-z0-9.-]+\.[a-z]{2,}/i);
      }
    }
  });
});
