// F-016 PR gate "worth fixing" rules, each on its own:
// - NFR-DAT-06: a date that is not on the calendar, or outside the years a timeline shows, is refused.
// - FR-004: the next page of a timeline uses the same "now" as the first, so no entry moves group between pages.
// - FR-023: a document that is gone is reported to the interaction's owner as gone, not as "not yours".
import { describe, expect, it } from "vitest";
import { createCursorKey } from "../../services/bff/src/api/record-cursor";
import { interactionChangeOf } from "../../services/bff/src/interactions/interaction-write-input";
import type { SourceGateways } from "../../services/bff/src/interactions/source-gateways";
import { viewSource } from "../../services/bff/src/interactions/source-view";
import type { RegisterReader } from "../../services/bff/src/register/register-reads";
import { registerTimelineEntryKind } from "../../services/bff/src/timeline/entry-kinds";
import { mergeTimeline } from "../../services/bff/src/timeline/timeline-merge";

describe("NFR-DAT-06 the date of an interaction", () => {
  for (const occurredAt of ["2026-02-30T01:00:00Z", "2026-04-31T01:00:00+10:00", "1969-12-31T00:00:00Z", "3000-01-01T00:00:00Z"]) {
    it(`nfr_dat_06 ${occurredAt} is refused`, () => {
      expect(interactionChangeOf({ occurredAt })).toEqual({ ok: false, field: "occurredAt" });
    });
  }
  it("nfr_dat_06 a leap day and a time with an offset are taken", () => {
    expect(interactionChangeOf({ occurredAt: "2028-02-29T09:00:00+11:00" }).ok).toBe(true);
    expect(interactionChangeOf({ occurredAt: "2026-03-01T00:30:00+11:00" }).ok).toBe(true);
  });
});

describe("FR-004 now is carried by the cursor", () => {
  it("fr_004 the second page is asked with the first page's now, however much later it is asked", async () => {
    const asked: string[] = [];
    const entry = (id: string) => ({
      kind: "probe", id, group: "history" as const, systemEntry: false, date: "2026-11-01T00:00:00Z", hasTime: false, subject: id,
      status: { word: "Open", tone: "steady" as const }, people: [], summary: null, source: null, path: `/probe/${id}`,
    });
    const remove = registerTimelineEntryKind({
      id: "probe", recordTypes: ["person"], supportedFilters: [],
      async page(call, after) {
        asked.push(call.now.toISOString());
        return { entries: after === null ? [entry("a"), entry("b")] : [entry("b")], hasMore: false };
      },
    });
    try {
      const cursorKey = createCursorKey();
      const callAt = (now: string) => ({
        reader: {} as RegisterReader, subject: { recordType: "person" as const, recordId: "p" }, subjectPeople: ["p"], filters: {}, now: new Date(now),
      });
      const first = await mergeTimeline({ call: callAt("2026-12-01T10:00:00Z"), pageSize: 1, cursorKey });
      if (first.kind !== "page") throw new Error("no first page");
      await mergeTimeline({ call: callAt("2026-12-02T10:00:00Z"), pageSize: 1, cursor: first.nextCursor, cursorKey });
      expect(asked).toEqual(["2026-12-01T10:00:00.000Z", "2026-12-01T10:00:00.000Z"]);
    } finally {
      remove();
    }
  });
});

describe("FR-023 a source document that cannot be read", () => {
  const gateways = {
    documentsFor: () => ({
      readDocumentDetails: async () => ({ status: "failure", error: { category: "not_found" } }),
    }),
  } as unknown as SourceGateways;
  const saved = (userIsOwner: boolean) => ({
    sourceType: "document", sourceLink: "SYNTHETIC-DRIVE/SYNTHETIC-ITEM", userIsOwner, ownerName: async () => "Synthetic Owner",
  });
  const claims = {} as never;

  it("fr_023 tells the owner it is gone", async () => {
    expect(await viewSource(gateways, claims, "request", saved(true))).toEqual({ outcome: "source_gone", sourceType: "document" });
  });
  it("fr_023 gives anyone else the combined answer", async () => {
    expect(await viewSource(gateways, claims, "request", saved(false))).toEqual({ outcome: "source_not_yours", sourceType: "document", ownerName: "Synthetic Owner" });
  });
});
