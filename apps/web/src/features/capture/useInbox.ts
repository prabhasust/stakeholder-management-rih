// The inbox's data (F-018 FR-013): the user's waiting items, a page at a time, and whether calendar matching is
// switched on in this build (it decides some words). It is read again when an item is confirmed or discarded.
import { useCallback, useEffect, useState } from "react";
import type { CaptureClient, CaptureItemSummary } from "./capture-client";
import { onInboxChanged } from "./capture-events";

interface InboxData {
  status: "loading" | "failed" | "ready";
  items: CaptureItemSummary[];
  nextCursor?: string;
  matchingSwitchedOn: boolean;
}

export function useInbox(client: CaptureClient) {
  const [data, setData] = useState<InboxData>({ status: "loading", items: [], matchingSwitchedOn: false });

  const reload = useCallback(async () => {
    try {
      // With no answer about matching, the words that promise less are used.
      const [page, switchedOn] = await Promise.all([
        client.listItems(),
        client.getSettings().then((settings) => settings.calendarMatchingAvailable, () => false),
      ]);
      setData({ status: "ready", items: page.items, nextCursor: page.nextCursor, matchingSwitchedOn: switchedOn });
    } catch {
      setData((held) => ({ ...held, status: "failed" }));
    }
  }, [client]);

  useEffect(() => {
    void reload();
    return onInboxChanged(() => void reload());
  }, [reload]);

  async function showMore() {
    try {
      const page = await client.listItems(data.nextCursor);
      setData((held) => ({ ...held, items: [...held.items, ...page.items], nextCursor: page.nextCursor }));
    } catch {
      setData((held) => ({ ...held, status: "failed" }));
    }
  }

  return { ...data, hasMore: data.nextCursor !== undefined, showMore: () => void showMore(), reload: () => void reload() };
}
