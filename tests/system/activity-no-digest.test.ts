// F-035 T085 (FS-DQ-05, FR-017; spec A-06): the weekly digest of changes is not built here; F-031 builds it.
// This test fails if a digest door, route, screen or scheduled job appears in what F-035 and the started system offer:
// - the ten activity doors (the F-035 contract),
// - every backend and background-service route (every operation of every served contract),
// - the web app's addresses (scripts/list-routes.ts, plus the activity screens' own addresses), the navigation items and
//   the activity screen files,
// - the scheduled jobs of the background service (one file per job in services/background/src/jobs).
// Why names and not source text: `digest` is also the name of the hash call (`createHash(...).digest("hex")`).
// Not covered on purpose: Home's "Weekly digest" card (F-025, HomeBoard.tsx) is an empty placeholder on Home, not a route,
// screen or job; it reads no data and is F-031's to fill.
// It reads files only; nothing is started.
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACTIVITY_RECORD_KINDS, FEED_PATH, FOLLOWING_PATH, recordActivityPath } from "../../apps/web/src/features/activity/activity-paths";
import { NAVIGATION_CATALOGUE } from "../../packages/navigation-catalogue/navigation-catalogue";
import { appRoutes } from "../../scripts/list-routes";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { loadContractFile, operationsOf } from "../helpers/openapi-refs";
import { declaredOperations } from "../support/activity-doors";

/** A name that says digest, in any case: `weeklyDigest`, `/digest`, `DigestPage.tsx`, `send-digest.ts`. */
const DIGEST = /digest/i;

/** The names among `names` that say digest. Empty when there are none. */
function digestNamesIn(names: readonly string[]): string[] {
  return names.filter((name) => DIGEST.test(name));
}

/** Each activity door as `operationId METHOD path`. */
function activityDoorNames(): string[] {
  return declaredOperations().map((operation) => `${operation.name} ${operation.method} ${operation.path}`);
}

/** Each operation of every served contract (backend and background service) as `operationId METHOD path`. */
function servedRouteNames(): string[] {
  // F-031 (T021) builds the digest, as this file's first line says it will, so its contract is the one contract left out.
  return SERVED_CONTRACTS.filter((contract) => contract.feature !== "F-031").flatMap((contract) =>
    operationsOf(loadContractFile(contract.path)).map(({ method, path, operation }) => `${String(operation.operationId)} ${method} ${path}`),
  );
}

/** Every address the web app answers, the navigation items, and the file names of the activity screens and feed parts. */
function webAppNames(): string[] {
  const activityAddresses = [FEED_PATH, FOLLOWING_PATH, ...ACTIVITY_RECORD_KINDS.map((kind) => recordActivityPath(kind, "{id}"))];
  return [
    ...appRoutes().map((route) => route.path),
    ...activityAddresses,
    ...NAVIGATION_CATALOGUE.map((item) => `${item.itemKey} ${item.title}`),
    ...readdirSync("apps/web/src/features/activity"),
    ...readdirSync("apps/web/src/shared/feed"),
  ];
}

/** The background service's jobs, one file each; a schedule runs only a job listed here. */
const scheduledJobNames = (): string[] => readdirSync("services/background/src/jobs");

describe("FS-DQ-05 no weekly digest in F-035 (FR-017, A-06; the digest is F-031's)", () => {
  it("fs_dq_05 the check finds a digest route planted in memory", () => {
    const planted = [...servedRouteNames(), "listWeeklyDigest GET /api/v1/activity/digest"];
    expect(digestNamesIn(planted)).toEqual(["listWeeklyDigest GET /api/v1/activity/digest"]);
  });

  it("fs_dq_05 none of the ten activity doors is a digest", () => {
    expect(activityDoorNames()).toHaveLength(10);
    expect(digestNamesIn(activityDoorNames())).toEqual([]);
  });

  it("fs_dq_05 no backend or background-service route is a digest", () => {
    expect(digestNamesIn(servedRouteNames())).toEqual([]);
  });

  it("fs_dq_05 no web app address, navigation item or activity screen is a digest", () => {
    expect(digestNamesIn(webAppNames())).toEqual([]);
  });

  it("fs_dq_05 no scheduled job is a digest", () => {
    expect(scheduledJobNames().length).toBeGreaterThan(0);
    expect(digestNamesIn(scheduledJobNames())).toEqual([]);
  });
});
