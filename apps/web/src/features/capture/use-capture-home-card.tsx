// The user's capture count and first waiting items for Home (F-018 FR-013; owner, 15 Dec 2026: list the items like the
// other rows). Home's cards call this when they are drawn, not the shell at start, so the first load of the app carries
// none of it (the same way as F-023's risk card).
import { useState } from "react";
import type { HomeWaitingLoad } from "../../shared/records/home-card-registry";
import { createCaptureClient, type CaptureClient } from "./capture-client";
import { announceInboxChanged } from "./capture-events";
import { SOURCE_KINDS } from "./CaptureItemList";
import { INBOX_WORDS, MARK_WORDS } from "./capture-messages";
import { CAPTURE_INBOX_PATH } from "./capture-paths";
import { useCaptureSignIn } from "./capture-sign-in";

/** Home lists as many waiting items as its other rows hold at most. */
const HOME_ITEMS = 5;

/**
 * Dismisses one item from Home (owner, 15 Dec 2026), through the same two doors the review page uses: the review read
 * gives the item's current version, and the dismiss write needs it (If-Match). A dismissed item keeps only its status
 * and source facts (F-018 FR-017), so Home asks the user to say yes first. The inbox count is told to read again.
 */
async function dismissFromHome(client: CaptureClient, id: string): Promise<void> {
  const review = await client.openItem(id);
  await client.dismissItem({ idempotencyKey: crypto.randomUUID() }, id, review.version);
  announceInboxChanged();
}

/** What Home's "To confirm" card should load, or undefined for a user who does not use capture. */
export function useCaptureHomeCard(): HomeWaitingLoad | undefined {
  const signIn = useCaptureSignIn();
  const [load] = useState<HomeWaitingLoad | undefined>(() => {
    if (signIn === undefined) return undefined;
    const client = createCaptureClient(signIn);
    return async () => {
      // The count and the first page of the list are read together. The list is the inbox's own, so Home shows the
      // titles the inbox shows: a note says "Notes added", never its text.
      const [{ newCount, more }, page] = await Promise.all([client.getCount(), client.listItems()]);
      if (newCount === 0) return undefined;
      const items = page.items.slice(0, HOME_ITEMS).map((item) => ({
        id: item.id,
        title: item.title,
        href: `${CAPTURE_INBOX_PATH}/${item.id}`,
        kindWord: SOURCE_KINDS[item.sourceType].word,
        icon: SOURCE_KINDS[item.sourceType].icon,
        date: item.date,
        marks: item.marks.map((mark) => MARK_WORDS[mark]).filter((words): words is string => words !== undefined),
      }));
      return {
        total: newCount, atLeast: more, linkWords: INBOX_WORDS.openInbox, href: CAPTURE_INBOX_PATH, items,
        dismiss: (id: string) => dismissFromHome(client, id),
      };
    };
  });
  return load;
}
