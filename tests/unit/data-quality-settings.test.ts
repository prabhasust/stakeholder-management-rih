// F-031 T064 (FR-012, NFR-UX-10, A-10): the data quality settings module reads each setting as the user, once per request, and says
// "unavailable" with the key and the reason when it cannot be read: a missing row, text that does not read for its kind, or a failed
// store read. It never returns a default. Each unavailable key is reported as one diagnostic line (key and reason, never a value).
import { describe, expect, it } from "vitest";
import { completenessKey, readCompleteness, readReviewMonths, readStaleDays, reviewMonthsKey } from "../../services/bff/src/data-quality/data-quality-settings";
import type { RegisterReader } from "../../services/bff/src/register/register-reads";

type Stored = Record<string, string | "store-failure">;

/** A reader that answers only `readSettingText` (the one call the module makes) and counts how often it was asked. */
function readerOf(stored: Stored): { reader: RegisterReader; asked: string[] } {
  const asked: string[] = [];
  const reader = {
    request: { caller: { requestId: "req-1" } },
    async readSettingText(key: string) {
      asked.push(key);
      if (stored[key] === "store-failure") return { ok: false as const, failure: { status: "failure", error: { category: "unavailable" } } };
      return { ok: true as const, value: stored[key] };
    },
  } as unknown as RegisterReader;
  return { reader, asked };
}

describe("T064 the data quality settings", () => {
  it("fr_012 reads the review months, the stale days and a completeness list as the settings hold them", async () => {
    const { reader } = readerOf({
      "review.months.personAndOrganisation": "6", "review.months.position": "3", "stale.days": "60",
      [completenessKey("issue")]: JSON.stringify(["responsiblePerson", "steward"]),
    });
    expect(await readReviewMonths(reader, "person", () => undefined)).toEqual({ ok: true, value: 6 });
    expect(await readReviewMonths(reader, "position", () => undefined)).toEqual({ ok: true, value: 3 });
    expect(await readStaleDays(reader, () => undefined)).toEqual({ ok: true, value: 60 });
    expect(await readCompleteness(reader, "issue", () => undefined)).toEqual({ ok: true, value: ["responsiblePerson", "steward"] });
  });

  it("nfr_ux_10 a missing row, unreadable text and a failed read are unavailable with the key and the reason, and one line each", async () => {
    const lines: string[] = [];
    const { reader } = readerOf({ "review.months.position": "soon", "stale.days": "store-failure" });
    expect(await readReviewMonths(reader, "person", (line) => lines.push(line))).toMatchObject({ ok: false, key: "review.months.personAndOrganisation", reason: "missing" });
    expect(await readReviewMonths(reader, "position", (line) => lines.push(line))).toMatchObject({ ok: false, key: "review.months.position", reason: "unreadable" });
    expect(await readStaleDays(reader, (line) => lines.push(line))).toMatchObject({ ok: false, key: "stale.days", reason: "store_failure" });
    expect(lines.map((line) => JSON.parse(line))).toEqual([
      { diagnostic: "setting_unreadable", key: "review.months.personAndOrganisation", reason: "no_row", requestId: "req-1" },
      { diagnostic: "setting_unreadable", key: "review.months.position", reason: "not_readable", requestId: "req-1" },
      { diagnostic: "setting_unreadable", key: "stale.days", reason: "not_readable", requestId: "req-1" },
    ]);
    expect(lines.join(""), "no stored value in a line").not.toContain("soon");
  });

  it("nfr_ux_10 a setting is read, and reported when unavailable, once per request", async () => {
    const lines: string[] = [];
    const { reader, asked } = readerOf({});
    await readStaleDays(reader, (line) => lines.push(line));
    await readStaleDays(reader, (line) => lines.push(line));
    expect(asked, "the store is asked once").toEqual(["stale.days"]);
    expect(lines, "support is told once").toHaveLength(1);
  });

  it("fr_004 an issue has no review period: it has no key and is never given a number", async () => {
    expect(reviewMonthsKey("issue")).toBeUndefined();
    expect(await readReviewMonths(readerOf({}).reader, "issue", () => undefined)).toMatchObject({ ok: false, reason: "unreadable" });
  });
});
