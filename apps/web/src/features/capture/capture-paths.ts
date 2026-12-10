// The capture inbox's addresses: the list, and one item under it.
export const CAPTURE_INBOX_PATH = "/capture-inbox";
const ITEM_ADDRESS = /^\/capture-inbox\/([0-9a-fA-F-]{36})$/;

/** What an address under the inbox names, or undefined when capture has no page there. */
export function capturePageOf(path: string): { itemId?: string } | undefined {
  if (path === CAPTURE_INBOX_PATH) return {};
  const item = ITEM_ADDRESS.exec(path);
  return item === null ? undefined : { itemId: item[1] };
}
