// F-051 T016 (TS-14; FR-056): every address the web app answers, with its row of the "Screens" table in plan.md.
// Run `npx tsx scripts/list-routes.ts`; it fails when a route has no row, so a new page cannot arrive unthemed and
// unchecked. The web app has no router table of its own: the addresses come from the navigation catalogue, the
// register's path constants, the proving and style-guide routes, and the feature folders the shell imports.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PROVING_LIST_TABLES, PROVING_RECORD_TABLES } from "../apps/web/src/features/framework-proving/proving-routes";
import { NEW_ORGANISATION_PATH, NEW_PERSON_PATH, recordPathOf } from "../apps/web/src/features/register/register-paths";
import { commitmentPathOf, editCommitmentPathOf, NEW_COMMITMENT_PATH, REMOVED_COMMITMENTS_PATH } from "../apps/web/src/features/commitments/commitment-paths";
import { editIssuePathOf, issuePathOf, NEW_ISSUE_PATH } from "../apps/web/src/features/issues/issue-paths";
import { positionPathOf } from "../apps/web/src/features/message-library/library-paths";
import { editRiskPathOf,NEW_RISK_PATH, riskPathOf } from "../apps/web/src/features/risks/risk-paths";
import { STYLE_GUIDE_PATH } from "../apps/web/src/features/style-guide/style-guide-route";
import { NAVIGATION_CATALOGUE } from "../packages/navigation-catalogue";

export interface AppRoute { path: string; row: number | undefined }

/** The row of each built navigation item. A built item missing here has no row, which fails the check. */
const ROW_OF_BUILT_ITEM: Record<string, number> = { home: 3, stakeholders: 12, organisations: 13, "priority-map": 27, interactions: 26, risks: 27, "capture-inbox": 27, "my-commitments": 27, issues: 27, positions: 27, accountability: 27, dashboards: 27, migration: 27, "knowledge-sessions": 27, "policy-watch": 27, feed: 27, briefings: 27, "data-quality": 27, admin: 28, "access-report": 29 };
const ROW_NOT_READY_YET = 6;

/** The feature folders whose pages the rows below cover. A page from a new folder needs a row first. */
// `ask` is F-028's pane, row 25: it has no address of its own and opens over any page.
// `activity` is F-035's feed, Following list and record activity page, opened from the navigation item `feed` (CR-F035-05 A); they are
// counted under row 27 as the later features' pages are. F-051's plan is not edited here; see F-035 implementation-notes.md.
// `data-quality` and `digest` are F-031's Data quality page and weekly digest page, "any other screen on the base" (row 27); F-051's plan is not edited here.
// `notifications` is F-032's bell, list panel and Profile section: the pages are "any other screen on the base" (row 27); F-051's plan is not edited here.
const FEATURES_WITH_ROWS = ["accountability", "activity", "admin", "ask", "briefings", "capture", "commitments", "dashboards", "data-quality", "digest", "documents", "framework-proving", "interactions", "issues", "message-library", "migration", "notifications", "policy-watch", "register", "relationships", "risks", "shell", "style-guide"];

const SOURCE = "apps/web/src";

export function appRoutes(): AppRoute[] {
  return [
    ...NAVIGATION_CATALOGUE.map((item) => ({ path: item.path, row: item.built ? ROW_OF_BUILT_ITEM[item.itemKey] : ROW_NOT_READY_YET })),
    { path: recordPathOf("person", "{id}"), row: 14 },
    { path: recordPathOf("organisation", "{id}"), row: 15 },
    { path: NEW_PERSON_PATH, row: 16 },
    { path: NEW_ORGANISATION_PATH, row: 17 },
    { path: NEW_RISK_PATH, row: 27 },
    { path: riskPathOf("{id}"), row: 27 },
    { path: editRiskPathOf("{id}"), row: 27 },
    // F-021: the commitment screens are "any other screen on the base" (row 27), as F-023's are.
    ...[NEW_COMMITMENT_PATH, REMOVED_COMMITMENTS_PATH, commitmentPathOf("{id}"), editCommitmentPathOf("{id}")].map((path) => ({ path, row: 27 })),
    // F-022: the issue screens are "any other screen on the base" (row 27), as F-023's are.
    ...[NEW_ISSUE_PATH, issuePathOf("{id}"), editIssuePathOf("{id}"), positionPathOf("{id}")].map((path) => ({ path, row: 27 })),
    { path: STYLE_GUIDE_PATH, row: 23 },
    // F-033: one batch and one session, "any other screen on the base" (row 27).
    // F-045: one policy watch item, the same.
    ...["/migration/{id}", "/knowledge-sessions/{id}", "/policy-watch/{id}"].map((path) => ({ path, row: 27 })),
    // F-018's own addresses beside the capture inbox.
    ...["/capture-inbox/{id}", "/profile"].map((path) => ({ path, row: 27 })),
    // F-024's document page (document-paths.ts, CR-F024-06), "any other screen on the base" (row 27) as F-021's are.
    { path: "/documents/{driveId}/{itemId}", row: 27 },
    // F-016's own addresses; they live in its pages, which are loaded on demand.
    ...["/interactions/new", "/interactions/removed", "/interactions/{id}"].map((path) => ({ path, row: 26 })),
    ...PROVING_LIST_TABLES.map((table) => ({ path: `/framework/records/${table}`, row: 24 })),
    ...PROVING_RECORD_TABLES.map((table) => ({ path: `/framework/records/${table}/{id}`, row: 24 })),
  ];
}

/** The navigation items a feature registers a page for, wherever in the web app it does so. */
function registeredItemKeys(): string[] {
  const files = readdirSync(SOURCE, { recursive: true, encoding: "utf8" }).filter((file) => /\.tsx?$/.test(file) && !file.includes(".test."));
  return files.flatMap((file) => [...readFileSync(join(SOURCE, file), "utf8").matchAll(/registerFeaturePage\("([a-z-]+)"/g)].map((match) => match[1]));
}

/** The feature folders the shell takes pages from. */
function featuresTheShellImports(): string[] {
  const shell = readFileSync(join(SOURCE, "features/shell/components/Shell.tsx"), "utf8");
  return [...shell.matchAll(/from "\.\.\/\.\.\/([a-z-]+)\//g)].map((match) => match[1]);
}

/** Each route, registered page or page folder that no row of the Screens table covers. Empty when all are covered. */
export function routesWithoutRow(): string[] {
  return [
    ...appRoutes().filter((route) => route.row === undefined).map((route) => `route ${route.path}`),
    ...registeredItemKeys().filter((key) => ROW_OF_BUILT_ITEM[key] === undefined).map((key) => `registered page ${key}`),
    ...[...new Set(featuresTheShellImports())].filter((folder) => !FEATURES_WITH_ROWS.includes(folder)).map((folder) => `pages of features/${folder}`),
  ];
}

if (process.argv[1]?.endsWith("list-routes.ts")) {
  for (const route of appRoutes()) console.log(`${String(route.row ?? "none").padStart(4)}  ${route.path}`);
  const gaps = routesWithoutRow();
  if (gaps.length > 0) {
    console.error(`No row in the Screens table of plan.md for: ${gaps.join(", ")}`);
    process.exitCode = 1;
  }
}
