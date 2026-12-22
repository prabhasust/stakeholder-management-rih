// F-010 FR-004, FR-006, FS-ACC-01: the shared navigation catalogue and the role labels.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  HUB_ROLE_IDS,
  HUB_ROLE_LABELS,
  NAVIGATION_CATALOGUE,
  NAVIGATION_GROUPS,
} from "../../../packages/navigation-catalogue";

describe("navigation catalogue (FS §9.3)", () => {
  // F-033 CR-F033-04 part A adds Knowledge sessions (Engagement) and Migration review (Care): 17 items.
  // 18 since F-035 CR-F035-05 A: "Activity feed" sits under My work, after Commitments. F-034 CR-07 adds
  // Access report (Care): 19 items. F-045 CR-F045-09 adds Policy watch (Engagement), after Knowledge sessions: 20 items.
  it("holds 20 items in 5 groups, in FS §9.3 order, with the paths of data-model.md 1.2", () => {
    expect(NAVIGATION_CATALOGUE.map((item) => [item.groupKey, item.itemKey, item.title, item.path])).toEqual([
      ["my-work", "home", "Home", "/"],
      ["my-work", "capture-inbox", "Capture inbox", "/capture-inbox"],
      ["my-work", "my-commitments", "Commitments", "/my-commitments"],
      ["my-work", "feed", "Activity feed", "/feed"],
      ["relationships", "stakeholders", "Stakeholders", "/stakeholders"],
      ["relationships", "organisations", "Organisations", "/organisations"],
      ["relationships", "priority-map", "Priority map", "/priority-map"],
      ["engagement", "interactions", "Interactions", "/interactions"],
      ["engagement", "issues", "Issues", "/issues"],
      ["engagement", "positions", "Positions", "/positions"],
      ["engagement", "risks", "Risks", "/risks"],
      ["engagement", "accountability", "Accountability", "/accountability"],
      ["engagement", "knowledge-sessions", "Knowledge sessions", "/knowledge-sessions"],
      ["engagement", "policy-watch", "Policy watch", "/policy-watch"],
      ["insight", "dashboards", "Dashboards", "/dashboards"],
      ["insight", "briefings", "Briefings", "/briefings"],
      ["care", "data-quality", "Data quality", "/data-quality"],
      ["care", "migration", "Migration review", "/migration"],
      ["care", "admin", "Admin", "/admin"],
      ["care", "access-report", "Access report", "/access-report"],
    ]);
    expect(NAVIGATION_GROUPS.map((group) => group.title)).toEqual(["My work", "Relationships", "Engagement", "Insight", "Care"]);
  });

  // F-014 CR-F014-03 builds Stakeholders and Organisations, F-016 CR-F016-04 builds Interactions, F-023 CR-F023-04
  // builds Risks, F-018 CR-F018-05 builds the Capture inbox, F-021 CR-F021-04 builds Commitments, F-025 CR-F025-05 builds
  // Priority map, F-026 builds Accountability, F-027 CR-F027-04 builds Dashboards, F-030 CR-F030-05 builds Briefings, F-033 CR-F033-04 part A builds Knowledge
  // sessions and Migration review, F-035 builds the feed, F-034 builds Admin and Access report, F-022 CR-F022-06 builds Issues (and,
  // later in its tasks, Positions), F-045 T051 builds Policy watch, F-030 builds Briefings, F-031 CR-F031-08 part A builds Data quality;
  // every other item is still not built.
  it("marks home, capture inbox, commitments, feed, stakeholders, organisations, priority map, interactions, issues, positions, risks, accountability, knowledge sessions, policy watch, dashboards, briefings, data quality, migration review, admin and access report as built, and nothing else", () => {
    expect(NAVIGATION_CATALOGUE.filter((item) => item.built).map((item) => item.itemKey)).toEqual(["home", "capture-inbox", "my-commitments", "feed", "stakeholders", "organisations", "priority-map", "interactions", "issues", "positions", "risks", "accountability", "knowledge-sessions", "policy-watch", "dashboards", "briefings", "data-quality", "migration", "admin", "access-report"]);
  });
});

describe("hub role labels (FS §2.2)", () => {
  it("holds the nine identifiers in the fixed order", () => {
    expect(HUB_ROLE_IDS).toEqual([
      "engager", "relationship_owner", "se_lead", "approver", "data_steward",
      "executive", "hub_administrator", "compliance_reviewer", "support_admin",
    ]);
  });

  it("has a label for each identifier, and each label equals the FS §2.2 cell", () => {
    const text = readFileSync("governance/baseline/functional-spec.md", "utf8").split("\n");
    const start = text.findIndex((line) => line.startsWith("### 2.2"));
    const cells: string[] = [];
    for (const line of text.slice(start + 1)) {
      if (line.startsWith("|")) cells.push(line.split("|")[1].trim());
      else if (cells.length > 0) break;
    }
    const roleCells = cells.slice(2); // the first two rows are the column titles and the line under them
    expect(roleCells).toHaveLength(9);
    HUB_ROLE_IDS.forEach((id, index) => expect(HUB_ROLE_LABELS[id]).toBe(roleCells[index]));
  });
});
