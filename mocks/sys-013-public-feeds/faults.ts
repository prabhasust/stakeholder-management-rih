// The two feeds faults that change a page's content (feeds-mock.md "Fault modes"). `down`, `slow` and `throttled`
// are shared with the portal mock (mocks/shared/public-source-faults.ts).

/**
 * `bad_data`: the unfinished JSON text of FAULT-SYS-013-MALFORMED becomes one element of `items`, at index 1, or last
 * when there is at most one item. The reply still parses as JSON; only that element fails the item schema.
 */
export function withBadElement(items: readonly unknown[], payload: string): unknown[] {
  const position = items.length >= 2 ? 1 : items.length;
  return [...items.slice(0, position), payload, ...items.slice(position)];
}

/** `duplicate`: the named item is sent twice. A page that does not hold it is unchanged. */
export function withItemTwice<Item extends { itemId: string }>(items: readonly Item[], itemId: string | undefined): Item[] {
  const position = items.findIndex((item) => item.itemId === itemId);
  if (position < 0) return [...items];
  return [...items.slice(0, position + 1), items[position], ...items.slice(position + 1)];
}
