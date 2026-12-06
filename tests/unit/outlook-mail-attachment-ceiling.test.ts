// F-017 T022 (T-ATT-03; FR-004, DEC-F017-19): the mail connector never returns attachment content above the attachment
// ceiling. It checks the listed size before asking for the content, and the decoded content after.
import { afterEach, describe, expect, it } from "vitest";
import { CAST_TO_HUB_USER, graphIdOf, mailRecords, startOutlookHarness, type OutlookHarness } from "../helpers/outlook-harness";
import type { SeedRecord } from "../support/outlook-seed-files";

const owner = CAST_TO_HUB_USER["EVO-001"];
const letter = mailRecords().find((record) => record.itemId.startsWith("MAIL-LETTER-001-") && record.ownerUserId === owner) as SeedRecord;
const file = (letter.realInterfaceForm.attachments as Array<{ id: string; size: number; contentBytes?: string; isInline: boolean }>)
  .find((attachment) => attachment.contentBytes !== undefined && !attachment.isInline) as { id: string; size: number; contentBytes: string };

let harness: OutlookHarness | undefined;
afterEach(async () => { await harness?.close(); harness = undefined; });

describe("T-ATT-03 the attachment ceiling", () => {
  it("refuses a listed size above the ceiling with attachment_too_large, and asks for no content", async () => {
    harness = await startOutlookHarness({ mail: { attachmentCeilingBytes: file.size - 1 } });
    const before = harness.mailLog().length;
    const result = await harness.mailConnector.readAttachment(harness.as(owner), graphIdOf(letter), file.id);
    expect(result.status).toBe("failure");
    if (result.status === "failure") expect(result.error).toMatchObject({ category: "bad_data", ruleId: "attachment_too_large" });
    expect("value" in result).toBe(false);
    expect(harness.mailLog().slice(before).map((entry) => entry.operation)).toEqual(["getMessage"]);
  });

  it("refuses content whose decoded size is above the ceiling although the listed size was not, and returns nothing", async () => {
    harness = await startOutlookHarness({ mail: { attachmentCeilingBytes: file.size } });
    const oversized = Buffer.alloc(file.size + 1, 0x41).toString("base64");
    harness.onSend = (request) => (request.path.includes("/attachments/")
      ? {
        status: 200, headers: { "content-type": "application/json" }, bytes: Buffer.alloc(0),
        body: { "@odata.type": "#microsoft.graph.fileAttachment", id: file.id, name: "letter.txt", contentType: "text/plain", size: file.size, isInline: false, contentBytes: oversized },
      }
      : undefined);
    const result = await harness.mailConnector.readAttachment(harness.as(owner), graphIdOf(letter), file.id);
    expect(result.status).toBe("failure");
    if (result.status === "failure") expect(result.error.category).toBe("bad_data");
    expect("value" in result).toBe(false);
  });
});
