// The activity client of an activity control (F-035), with the real one loaded when the first call is made.
// Why: the Follow and Mention controls on a record's header are part of the app's first load, and they used to bring the whole client
// with them. This file stays tiny. F-030 needed the room to keep the first load under F-010's budget (180,000 bytes gzip).
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import type { ActivityClient } from "./activity-client";

export function createLazyActivityClient(options: BackendDoorOptions): ActivityClient {
  let loaded: Promise<ActivityClient> | undefined;
  const real = (): Promise<ActivityClient> => {
    loaded ??= import("./activity-client.js").then((module) => module.createActivityClient(options));
    return loaded;
  };

  return {
    listFeed: async (...args) => (await real()).listFeed(...args),
    listFollowing: async (...args) => (await real()).listFollowing(...args),
    getRecordSocial: async (...args) => (await real()).getRecordSocial(...args),
    followRecord: async (...args) => (await real()).followRecord(...args),
    stopFollowing: async (...args) => (await real()).stopFollowing(...args),
    listRecordActivity: async (...args) => (await real()).listRecordActivity(...args),
    listColleagues: async (...args) => (await real()).listColleagues(...args),
    sendMention: async (...args) => (await real()).sendMention(...args),
    markNoted: async (...args) => (await real()).markNoted(...args),
    removeNotedMark: async (...args) => (await real()).removeNotedMark(...args),
  };
}
