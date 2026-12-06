// T-SEED-04: a document's date is held as an offset in days from T and re-based to the run's current time when the
// documents mock builds a run (FR-027, Story 4 s6, SYN-SEED-03, SYN-TIM-01).
import { describe, expect, it } from "vitest";
import { loadFolderLayout } from "../../connectors/document-store/folder-layout";
import { DocumentsStore } from "../../mocks/document-store/store";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import { documentItems } from "../helpers/documents-seed-files";

const DAY = 24 * 60 * 60 * 1000;

describe("T-SEED-04 document dates are re-based to the run's time", () => {
  it.each([new Date("2026-12-03T00:00:00Z"), new Date("2030-06-15T00:00:00Z")])("gives each file T + its offset in days when T is %s", (now) => {
    const store = new DocumentsStore(loadMockSeed("sys-004"), now, loadFolderLayout());
    for (const item of documentItems()) {
      const file = store.file(item.graphItemId);
      expect(file?.createdAt, item.itemId).toBe(now.getTime() + item.dateOffset * DAY);
    }
  });
});
