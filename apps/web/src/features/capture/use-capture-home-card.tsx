// The user's capture count for Home (F-018 FR-013). Home's cards call this when they are drawn, not the shell at start,
// so the first load of the app carries none of it (the same way as F-023's risk card).
import { useState } from "react";
import type { HomeWaitingLoad } from "../../shared/records/home-card-registry";
import { createCaptureClient } from "./capture-client";
import { INBOX_WORDS } from "./capture-messages";
import { CAPTURE_INBOX_PATH } from "./capture-paths";
import { useCaptureSignIn } from "./capture-sign-in";

/** What Home's "To confirm" card should load, or undefined for a user who does not use capture. */
export function useCaptureHomeCard(): HomeWaitingLoad | undefined {
  const signIn = useCaptureSignIn();
  const [load] = useState<HomeWaitingLoad | undefined>(() => {
    if (signIn === undefined) return undefined;
    const client = createCaptureClient(signIn);
    return async () => {
      const { newCount, more } = await client.getCount();
      if (newCount === 0) return undefined;
      const count = `${newCount}${more ? "+" : ""}`;
      return { words: INBOX_WORDS.homeCount(count), linkWords: INBOX_WORDS.openInbox, href: CAPTURE_INBOX_PATH };
    };
  });
  return load;
}
