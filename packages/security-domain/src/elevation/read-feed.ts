// Reads one list from the privileged access tool, every page, and keeps the tool's cursor (decision D-CUR).
// The cursor is stored only after every page has been handled, so a failure part way means the next run
// reads the same pages again, never skips any. Handling an item must therefore be safe to repeat.
import type { Clock, PamFeed, ReadCursorStore, ToolPage } from "../ports";

type ReadPage<Item> = (cursor: string | undefined, pageToken?: string) => Promise<ToolPage<Item>>;

/** The connector marks a failure caused by the tool refusing a stored cursor. */
function cursorWasRefused(thrown: unknown): boolean {
  return (thrown as { cursorRefused?: unknown } | null)?.cursorRefused === true;
}

/** Reads every page after `cursor`, handing each item over; returns the cursor of the last page. */
async function readAllPages<Item>(
  readPage: ReadPage<Item>,
  cursor: string | undefined,
  handle: (item: Item) => Promise<void>,
): Promise<string> {
  let page = await readPage(cursor);
  for (;;) {
    for (const item of page.items) await handle(item);
    if (!page.nextPageToken) return page.cursor;
    page = await readPage(undefined, page.nextPageToken);
  }
}

/**
 * If the tool refuses the stored cursor, the cursor is cleared and the list is read again from its first page
 * (the hub's handling is safe to repeat). A second refusal is not hidden: it is thrown for the caller to hold as bad data.
 */
export async function readFeed<Item>(
  feed: PamFeed,
  cursors: ReadCursorStore,
  clock: Clock,
  readPage: ReadPage<Item>,
  handle: (item: Item) => Promise<void>,
): Promise<void> {
  const stored = (await cursors.read(feed))?.cursor;
  let finalCursor: string;
  try {
    finalCursor = await readAllPages(readPage, stored, handle);
  } catch (thrown) {
    if (stored === undefined || !cursorWasRefused(thrown)) throw thrown;
    await cursors.save(feed, { cursor: undefined, updatedAt: clock.now().toISOString() });
    finalCursor = await readAllPages(readPage, undefined, handle);
  }
  await cursors.save(feed, { cursor: finalCursor, updatedAt: clock.now().toISOString() });
}
