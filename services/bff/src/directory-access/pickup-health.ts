// Pick-up health (FR-025, NFR-SEC-L03; data-model §6). Warns operations before users are refused: when no read has
// succeeded for `alertAfterMinutes` since the START of the last successful run, it sends one flow.failed, and F-008's
// "Flow failure" rule turns that into the alert. The start is the same instant the record's readAt holds, so the event
// is due at readAt + 30 and the first refusal at readAt + 60: the warning always comes first (the loader enforces it).
// One event per outage: the outage is named by the slot of the last success, which replicas share (data-model §6).
import type { SharedErrorCategory } from "../../../../connectors/shared/types";
import type { AccessChangeEvents } from "./access-change-events";
import { slotOf, type DirectoryPickupSettings } from "./pickup-settings";

export interface PickupHealthSnapshot {
  lastSuccessAt: Date;
  lastSuccessSlot: Date;
  eventSentForSlot?: Date;
  lastFailureCategory?: SharedErrorCategory;
}

export interface PickupHealth {
  /** `startedAt` of the successful run, not its finish. */
  onSuccess(startedAt: Date): void;
  onFailure(at: Date, category: SharedErrorCategory): void;
  /** Sends flow.failed when it is due. Called by its own timer and after each run. */
  check(at: Date): Promise<void>;
  snapshot(): PickupHealthSnapshot;
}

const MILLISECONDS_PER_MINUTE = 60_000;

export function createPickupHealth(deps: {
  events: Pick<AccessChangeEvents, "recordLatePickup">;
  settings: Pick<DirectoryPickupSettings, "alertAfterMinutes" | "anchor" | "everyMinutes">;
  /** Counts as the last success until the first real one, so a directory down from the start still raises the event. */
  processStartedAt: Date;
}): PickupHealth {
  const { events, settings } = deps;
  let lastSuccessAt = deps.processStartedAt;
  let lastSuccessSlot = slotOf(lastSuccessAt, settings);
  let eventSentForSlot: Date | undefined;
  let lastFailureCategory: SharedErrorCategory | undefined;

  const isDue = (at: Date) => at.getTime() - lastSuccessAt.getTime() >= settings.alertAfterMinutes * MILLISECONDS_PER_MINUTE;
  const alreadySent = () => eventSentForSlot?.getTime() === lastSuccessSlot.getTime();

  return {
    onSuccess(startedAt) {
      lastSuccessAt = startedAt;
      lastSuccessSlot = slotOf(startedAt, settings);
      lastFailureCategory = undefined;
    },

    onFailure(_at, category) {
      lastFailureCategory = category;
    },

    async check(at) {
      if (!isDue(at) || alreadySent()) return;
      // Marked before sending, so two checks that overlap never send twice for one outage.
      eventSentForSlot = lastSuccessSlot;
      await events.recordLatePickup({ lastSuccessSlot, category: lastFailureCategory ?? "stopped" });
    },

    snapshot() {
      const snapshot: PickupHealthSnapshot = { lastSuccessAt, lastSuccessSlot };
      if (eventSentForSlot) snapshot.eventSentForSlot = eventSentForSlot;
      if (lastFailureCategory) snapshot.lastFailureCategory = lastFailureCategory;
      return snapshot;
    },
  };
}
