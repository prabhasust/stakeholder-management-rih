// What the review says about each attachment, and what is never stored (TS-32; FR-022). An attached message, a link
// and a file over 4 MiB carry their reason; an inline image starts unticked. The storing assertions go green at T055.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, firstOf } from "../support/capture-calls";
import { messagesOf } from "../support/capture-pack-seeds";

type Attachment = { name: string; storable: boolean; notSavedReason?: string | null; tickedByDefault: boolean };

let system: StartedSystem;
// A confirm needs a person of our organisation, so the internal people are put in the register.
beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  await system.runInternalPeopleSync();
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

async function reviewOf(caseId: string) {
  const { userId, reference } = firstOf(caseId);
  const user = await captureUserOn(system, userId);
  const review = await user.saveAndOpen(reference);
  expect(review.status, review.text).toBe(200);
  return { user, review, attachments: review.body.attachments as Attachment[] };
}

const summaryOf = (attachments: Attachment[]) => attachments
  .map((file) => [file.name, file.storable, file.notSavedReason ?? null, file.tickedByDefault]);
const seededNames = (caseId: string) => messagesOf(caseId)[0].message.attachments.map((file) => file.name);
const documentTitles = () => system.records.readRows("srih_documents").map((row) => String(row.srih_title));

describe("TS-32 attachments that are never saved", () => {
  it("fr_022 CAP-C01 gives each unsavable attachment its reason", async () => {
    const [letter, attached, link, large] = seededNames("CAP-C01");
    const { attachments } = await reviewOf("CAP-C01");
    expect(summaryOf(attachments)).toEqual([
      [letter, true, null, true],
      [attached, false, "attached_item", false],
      [link, false, "link", false],
      [large, false, "too_large", false],
    ]);
  });

  it("fr_022 CAP-C10 starts the inline image unticked and the file ticked", async () => {
    const [image, file] = seededNames("CAP-C10");
    const { attachments } = await reviewOf("CAP-C10");
    expect(summaryOf(attachments)).toEqual([[file, true, null, true], [image, true, null, false]]);
  });

  it("fr_022 only a kept file is stored: not an unticked one, nor one that cannot be (green at T055)", async () => {
    const [image, file] = seededNames("CAP-C10");
    const { user, review } = await reviewOf("CAP-C10");
    const confirmed = await user.confirm(review, [file]);
    expect(confirmed.status, confirmed.text).toBe(201);
    expect(documentTitles()).toContain(file);
    expect(documentTitles()).not.toContain(image);
  });
});
