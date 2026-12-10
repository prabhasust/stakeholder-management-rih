// F-035 T014 (FR-001, FR-005; research R-08; data-model.md section 4): the feed's order, merge and keyset paging. Each source
// is read already sorted and the door merges them here: sort key `occurredOn` newest first, then `savedOn` newest first
// (the save order of two items with the same time), then `itemKind`, then `id`. An item in two sources is kept once.
// A page is cut after a key, never at an offset, so a change that arrives between two pages repeats and skips nothing.
// Same pattern as F-016's timeline-merge.ts, reused as a model and not imported (its key is the timeline's). Pure.

export interface FeedKey {
  /** When the change happened. */
  occurredOn: string;
  /** When the hub saved it (the store's `createdOn`). */
  savedOn: string;
  itemKind: string;
  id: string;
}

/** A time as a number; one that cannot be read counts as the oldest. */
const timeOf = (text: string): number => (Number.isNaN(Date.parse(text)) ? 0 : Date.parse(text));

/** Negative when `first` comes before `second`. */
export function compareKeys(first: FeedKey, second: FeedKey): number {
  return timeOf(second.occurredOn) - timeOf(first.occurredOn)
    || timeOf(second.savedOn) - timeOf(first.savedOn)
    || (first.itemKind < second.itemKind ? -1 : first.itemKind > second.itemKind ? 1 : 0)
    || (first.id < second.id ? -1 : first.id > second.id ? 1 : 0);
}

const keyOf = (item: FeedKey): FeedKey => ({ occurredOn: item.occurredOn, savedOn: item.savedOn, itemKind: item.itemKind, id: item.id });

/** The sources joined in the feed's order, each item once (the same kind and id from two sources). */
export function mergeSources<Item extends FeedKey>(sources: ReadonlyArray<readonly Item[]>): Item[] {
  const seen = new Set<string>();
  const unique = sources.flat().filter((item) => {
    const identity = `${item.itemKind}\n${item.id}`;
    if (seen.has(identity)) return false;
    seen.add(identity);
    return true;
  });
  return unique.sort(compareKeys);
}

/** One page of an ordered list: the items after `after`, at most `size`, and the key to continue from when more remain. */
export function pageOf<Item extends FeedKey>(items: readonly Item[], size: number, after?: FeedKey): { items: Item[]; next: FeedKey | undefined } {
  const rest = after === undefined ? [...items] : items.filter((item) => compareKeys(item, after) > 0);
  const page = rest.slice(0, size);
  return { items: page, next: rest.length > size ? keyOf(page[page.length - 1]) : undefined };
}

/** The key as the text F-013's cursor signs (`issueCursor`). It holds times and ids only, never a name or a word. */
export function cursorKeyOf(key: FeedKey): string {
  return Buffer.from(JSON.stringify([key.occurredOn, key.savedOn, key.itemKind, key.id]), "utf8").toString("base64url");
}

/** The key inside cursor text, or undefined when the text is not one (a refused cursor, never a guess). */
export function keyOfCursor(text: string): FeedKey | undefined {
  try {
    const parts: unknown = JSON.parse(Buffer.from(text, "base64url").toString("utf8"));
    if (!Array.isArray(parts) || parts.length !== 4 || !parts.every((part) => typeof part === "string")) return undefined;
    const [occurredOn, savedOn, itemKind, id] = parts as string[];
    return { occurredOn, savedOn, itemKind, id };
  } catch {
    return undefined;
  }
}
