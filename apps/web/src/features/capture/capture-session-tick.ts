// The session tick (F-018 FR-009; TS-47): while a capture user is signed in, the app asks for a matching run, then
// for a retry of waiting attachments, then (F-020) for the second phase of any confirm still to finish, at once and again after each interval. The calendar is only ever read on such a
// request, with the user's own token. A tick that fails says nothing: the next one tries again.
import type { CaptureClient } from "./capture-client";

/** Used when the settings cannot be read; the backend's own default. */
const USUAL_MINUTES = 10;

/**
 * Starts ticking and returns the way to stop.
 * @param onOffered called when a run put new meetings in the inbox, so the count can be read again
 */
export function startSessionTick(client: CaptureClient, onOffered: () => void): () => void {
  let stopped = false;
  let timer: number | undefined;

  async function tick(): Promise<void> {
    const run = await client.runMatching().catch(() => undefined);
    if (run !== undefined && run.offered > 0) onOffered();
    await client.retryWaitingAttachments().catch(() => undefined);
    // F-020 (CR-F020-03 d): after the attachment retries, the second phase of any confirm that did not finish.
    await client.finishFollowUps().catch(() => undefined);
  }

  void client.getSettings()
    .then((settings) => settings.sessionTickMinutes, () => USUAL_MINUTES)
    .then((minutes) => {
      if (stopped) return;
      void tick();
      timer = window.setInterval(() => void tick(), minutes * 60_000);
    });

  return () => {
    stopped = true;
    window.clearInterval(timer);
  };
}
