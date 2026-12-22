// The timeline client the app hands to the timeline session (F-016 TB-02), with the real one loaded when the first call is made.
// Why: a timeline is shown only on record pages, which are lazy chunks, but the app imported the real client itself, so it sat in the
// first load. This file stays tiny. F-030 needed the room to keep the first load under F-010's budget (180,000 bytes gzip).
import type { TimelineClient, TimelineClientOptions } from "./timeline-client";

export function createLazyTimelineClient(options: TimelineClientOptions): TimelineClient {
  let loaded: Promise<TimelineClient> | undefined;
  const real = (): Promise<TimelineClient> => {
    loaded ??= import("./timeline-client.js").then((module) => module.createTimelineClient(options));
    return loaded;
  };

  return {
    getTimeline: async (...args) => (await real()).getTimeline(...args),
    getFilterChoices: async (...args) => (await real()).getFilterChoices!(...args),
  };
}
