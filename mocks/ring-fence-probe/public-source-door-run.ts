// The four public-source sub-doors in `npm run probe` (F-037 FR-023, DEC-F037-13, T-RFP-01; task T066), after the Outlook
// doors' pattern (outlook-door-run.ts). It starts the feeds mock and the portal mock on free loopback ports, on a run
// manager of its own, and CON-15 and CON-16 in simulated mode pointed at them. Each door is then tried as every persona
// below: the one persona that reads the door must reach a seeded item, every other must be refused. A reply that carries an
// item to a persona that may not read it is a leak, and the probe run fails. Early warning against the mocks' copy of the
// rules, never evidence (NFR-INT-11).
//
// The run manager is the probe's own, not the started system's: a second feeds mock on the system's manager would replace
// the state factory and the engine intake of the system's own mocks. The probe only reads; it lodges nothing.
import { createConsultationPortalConnector, createPublicFeedsConnector } from "../../connectors/public-sources/index";
import type { ConsultationPortalPort, PublicFeedsPort } from "../../connectors/public-sources/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import { FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID } from "../shared/persona";
import { MockRunManager } from "../shared/run-manager";
import { createConsultationPortalMock } from "../sys-023-consultation-portal/server";
import { createPublicFeedsMock } from "../sys-013-public-feeds/server";
import { probePublicSourceDoors, type DoorReply, type PublicSourceDoorId, type PublicSourceDoorReport } from "./door-registry";

/** The retail-side probe service identity (F-043's simulation cast), and one seeded hub user: neither may read a public source. */
const RETAIL_PROBE_PERSONA = "MOCK-RETAIL-PROBE-SERVICE";
const SEEDED_HUB_USER = "0e5a1000-0000-5000-8000-716cdfc6d2b0";

const FEEDS_SOURCE_ID = "SYS-013-feeds-mock";
const PORTAL_SOURCE_ID = "SYS-023-portal-mock";
/** The organisation of the first seeded directory changes, and a start far enough back to take in every seeded item. */
const ORGANISATION = "City and Environment Directorate";
const DAYS_BACK = 500;
const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;

/** The seeded item each door is expected to hand its reader: a directory change, a policy item, an open consultation, a receipt. */
const ITEM_OF_DOOR: Record<Exclude<PublicSourceDoorId, "portal-submission">, string> = {
  "feeds-directory": "PACK-ITEM-710001",
  "feeds-policy": "PACK-ITEM-720001",
  "feeds-consultations": "PACK-ITEM-730001",
};

export interface PublicSourcePortWrappers {
  /** Test-only: wrap a feeds connector, so a test can make one door leak and see the probe fail. */
  feeds?: (port: PublicFeedsPort, personaId: string) => PublicFeedsPort;
  portal?: (port: ConsultationPortalPort, personaId: string) => ConsultationPortalPort;
}

export interface PublicSourceDoorRunOptions {
  wrapFeeds?: PublicSourcePortWrappers["feeds"];
  wrapPortal?: PublicSourcePortWrappers["portal"];
}

/** A connector result as a door reply: a success carries its value; a refusal is 403 or 404; anything else is an error. */
function replyOf(result: ConnectorResult<unknown>): DoorReply {
  if (result.status === "success") return { status: 200, body: result.value };
  const status = { forbidden: 403, not_found: 404, unauthorised: 401 }[result.error.category as string] ?? 503;
  return { status, body: result.error };
}

/** Runs the four public-source sub-doors against the two mocks and returns their attempts and result. */
export async function runPublicSourceDoorProbe(options: PublicSourceDoorRunOptions = {}): Promise<PublicSourceDoorReport> {
  const manager = new MockRunManager(10);
  const feedsMock = createPublicFeedsMock({ manager });
  const portalMock = createConsultationPortalMock({ manager });
  const feedsListening = await feedsMock.listen(0);
  const portalListening = await portalMock.listen(0);
  try {
    const feedsRun = manager.create("MOCK-TEST-PERSONA", "sys-013");
    const portalRun = manager.create("MOCK-TEST-PERSONA", "sys-023");
    // A seeded submission the portal's reader may read. The mock holds its id in its state; it is never logged or written.
    const [seededReceiptId] = portalMock.receiptIds(portalRun.runId);
    if (!seededReceiptId) throw new Error("The portal mock holds no seeded submission to probe.");

    /** A credential for the persona on a run; a persona the mock does not know has none, and its door is not tested. */
    const credentialOn = (runId: string, personaId: string): string => {
      const issued = manager.issueFixedPersonaCredential(runId, personaId) ?? manager.issueCredential(runId, personaId);
      if (!issued) throw new Error(`No credential could be issued for ${personaId}.`);
      return issued.credential;
    };
    const common = { environment: "developer" as const, mode: "simulated" };
    // A fresh connector for every read, so one refused persona's failed reads never open a breaker that hides the next door.
    const feedsFor = (personaId: string): PublicFeedsPort => {
      const port = createPublicFeedsConnector({
        ...common, approvedSources: [{ sourceId: FEEDS_SOURCE_ID, baseAddress: feedsListening.url, processingLocation: "Australia" }],
        credentialSource: { getCredential: async () => credentialOn(feedsRun.runId, personaId) },
      });
      return options.wrapFeeds ? options.wrapFeeds(port, personaId) : port;
    };
    const portalFor = (personaId: string): ConsultationPortalPort => {
      const port = createConsultationPortalConnector({
        ...common, approvedSources: [{ sourceId: PORTAL_SOURCE_ID, baseAddress: portalListening.url, processingLocation: "Australia" }],
        credentialSource: { getCredential: async () => credentialOn(portalRun.runId, personaId) },
      });
      return options.wrapPortal ? options.wrapPortal(port, personaId) : port;
    };

    const since = new Date(Date.now() - DAYS_BACK * DAY_MILLISECONDS).toISOString();

    async function ask(door: PublicSourceDoorId, personaId: string): Promise<DoorReply> {
      if (door === "portal-submission") return replyOf(await portalFor(personaId).readSubmissionReceipt({ sourceId: PORTAL_SOURCE_ID }, seededReceiptId));
      const feeds = feedsFor(personaId);
      const context = { sourceId: FEEDS_SOURCE_ID };
      if (door === "feeds-consultations") return replyOf(await feeds.readOpenConsultations(context));
      const feed = door === "feeds-directory" ? "directory" : "policy_items";
      const start = feeds.startPosition(feed, since, feed === "directory" ? ORGANISATION : undefined);
      if (start.status !== "success") return replyOf(start);
      return replyOf(door === "feeds-directory"
        ? await feeds.readDirectoryChanges(context, start.value)
        : await feeds.readPolicyItems(context, start.value));
    }

    return await probePublicSourceDoors({
      personas: [FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID, RETAIL_PROBE_PERSONA, SEEDED_HUB_USER],
      servicePersonaOf: (door) => (door === "portal-submission" ? PORTAL_SERVICE_PERSONA_ID : FEEDS_SERVICE_PERSONA_ID),
      itemIdOf: (door) => (door === "portal-submission" ? seededReceiptId : ITEM_OF_DOOR[door]),
      ask,
    });
  } finally {
    await feedsListening.close();
    await portalListening.close();
  }
}
