// One item of the feed, as the backend sends it. Kept on its own because both cards need it and FeedCard shows FeedInteractionCard.
import type { components } from "../../features/activity/activity-types";

export type FeedItem = components["schemas"]["FeedItem"];
