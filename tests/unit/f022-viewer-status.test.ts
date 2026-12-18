// F-022 T035 (FR-014, FR-019; data-model section 3; T-LIB-04, T-LIB-05): the status a viewer sees and the marker of an open version.
// The rows are the table of data-model.md section 3. A version the viewer may not open is not in `visibleVersions` (the store drops
// it before the hub sees it), so it changes nothing here, and the answers below never give it away.
import { describe, expect, it } from "vitest";
import {
  cardValuesOf, openVersionMarkerOf, openVersionWords, reviewOverdueOf, viewerStatusOf,
} from "../../services/bff/src/positions/viewer-status";

const version = (number: number, status: string, extra: Record<string, unknown> = {}) => ({ id: `v${number}`, versionNumber: number, status, ...extra });

describe("T035 the status a viewer sees (data-model section 3)", () => {
  it("fr_014 a retired position shows Retired to anyone who may open it, and an open version is no marker", () => {
    expect(viewerStatusOf("retired", [])).toBe("retired");
    expect(viewerStatusOf("retired", [version(4, "draft")])).toBe("retired");
    expect(openVersionMarkerOf("retired", [version(4, "draft")])).toBeUndefined();
  });

  it("fr_014 an approved position shows Approved to every viewer, with a marker only when the viewer may see the open version", () => {
    expect(viewerStatusOf("approved", [version(3, "approved")])).toBe("approved");
    expect(viewerStatusOf("approved", [version(3, "approved"), version(4, "in-review")])).toBe("approved");
    expect(openVersionMarkerOf("approved", [version(3, "approved")])).toBeUndefined();
    expect(openVersionMarkerOf("approved", [version(3, "approved"), version(4, "draft")])).toEqual({ number: 4, status: "draft" });
    expect(openVersionMarkerOf("approved", [version(3, "approved"), version(4, "in-review")])).toEqual({ number: 4, status: "in-review" });
  });

  it("fr_019 the words of the marker are 'Draft v4 in progress' and 'v4 in review'", () => {
    expect(openVersionWords({ number: 4, status: "draft" })).toBe("Draft v4 in progress");
    expect(openVersionWords({ number: 4, status: "in-review" })).toBe("v4 in review");
  });

  it("fr_014 a never-approved position shows its open version's status to its audience and Discarded when every version is discarded", () => {
    expect(viewerStatusOf("never-approved", [version(1, "draft")])).toBe("draft");
    expect(viewerStatusOf("never-approved", [version(1, "in-review")])).toBe("in-review");
    expect(viewerStatusOf("never-approved", [version(1, "discarded"), version(2, "discarded")])).toBe("discarded");
    expect(openVersionMarkerOf("never-approved", [version(1, "draft")])).toBeUndefined();
  });

  it("fr_019 a card keeps the approved title, type and issue of an approved position, and takes the open version's for a never-approved one", () => {
    const row = { title: "Approved title", positionType: "key-message", issue: "issue-a" };
    const open = version(4, "draft", { proposedTitle: "Proposed title", proposedType: "template", proposedIssue: "issue-b" });
    expect(cardValuesOf("approved", row, [version(3, "approved"), open])).toEqual({ title: "Approved title", positionType: "key-message", issue: "issue-a" });
    expect(cardValuesOf("never-approved", row, [open])).toEqual({ title: "Proposed title", positionType: "template", issue: "issue-b" });
    // Every version discarded: the position row's own values (the row as created or as last reset), never a discarded version's.
    expect(cardValuesOf("never-approved", row, [version(1, "discarded", { proposedTitle: "Gone" })])).toEqual({ title: "Approved title", positionType: "key-message", issue: "issue-a" });
  });

  it("fr_023 a position is overdue when it is not retired and its review date is before today in Canberra time", () => {
    const today = new Date("2026-12-16T00:30:00+11:00");
    expect(reviewOverdueOf("approved", "2026-12-15", today)).toBe(true);
    expect(reviewOverdueOf("approved", "2026-12-16", today)).toBe(false);
    expect(reviewOverdueOf("approved", "2027-01-01", today)).toBe(false);
    expect(reviewOverdueOf("retired", "2020-01-01", today)).toBe(false);
    expect(reviewOverdueOf("approved", null, today)).toBe(false);
    // 23:30 UTC on the 15th is already the 16th in Canberra, so a date of the 15th is overdue and the 16th is not.
    expect(reviewOverdueOf("approved", "2026-12-15", new Date("2026-12-15T23:30:00Z"))).toBe(true);
    expect(reviewOverdueOf("approved", "2026-12-16", new Date("2026-12-15T23:30:00Z"))).toBe(false);
  });
});
