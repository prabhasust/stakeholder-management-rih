// F-022 T026 (FR-003, FR-005; FS-DM-05): the one definition of an open issue, and the role filter over links. Pure
// functions, so no store: every issue of the pack's plan is run through them.
import { describe, expect, it } from "vitest";
import { isOpenIssue } from "../../services/bff/src/issues/issue-status";
import { issueIdsWithRole, sideOfPerson } from "../../services/bff/src/links/roles-of-links";
import { messageLayout } from "../support/issue-doors";

describe("T026 isOpenIssue (FR-003)", () => {
  it("fr_003 is true only for the stored status open, for every issue of the plan", () => {
    const issues = messageLayout().issues;
    expect(issues.length).toBeGreaterThan(0);
    for (const issue of issues) expect(isOpenIssue(issue.status), issue.caseId).toBe(issue.status === "open");
    expect(issues.some((issue) => issue.status === "open")).toBe(true);
    expect(issues.some((issue) => issue.status === "closed")).toBe(true);
  });

  it("fr_003 any other value is not open", () => {
    for (const value of ["closed", "Open", "OPEN", "", "in progress", undefined, null, 1]) expect(isOpenIssue(value), String(value)).toBe(false);
  });
});

describe("T026 the role of a link (FS-DM-05)", () => {
  it("fs_dm_05 an issue has a role when any link it holds has that role", () => {
    const links = [
      { artefact: "issue-1", role: "role-a" }, { artefact: "issue-1", role: "role-b" },
      { artefact: "issue-2", role: "role-b" }, { artefact: "issue-3", role: "role-c" },
    ];
    expect([...issueIdsWithRole(links, "role-b")].sort()).toEqual(["issue-1", "issue-2"]);
    expect([...issueIdsWithRole(links, "role-a")]).toEqual(["issue-1"]);
    expect(issueIdsWithRole(links, "role-none").size).toBe(0);
    expect(issueIdsWithRole([], "role-a").size).toBe(0);
  });

  it("fs_dm_05 the side of a role matches the person: stakeholder for an external person, client for an internal one", () => {
    expect(sideOfPerson("external")).toBe("stakeholder");
    expect(sideOfPerson("internal")).toBe("client");
  });
});
