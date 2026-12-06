// The interaction screens' client (F-016 contracts/interaction-bff.openapi.yaml; NFR-INT-06). It calls only the
// backend-for-frontend, on the app's own origin, with the user's token and a new X-Request-Id on every request.
//
// T018 builds the read side: the person timeline. It is the shared timeline block's client, so the record page and
// the block make the same call the same way. The form and removal calls are added with their tasks (T023 onward).
import { createTimelineClient, type TimelineClient, type TimelineClientOptions } from "../../shared/timeline/timeline-client";
import type { components } from "./interaction-types";

type Schemas = components["schemas"];
export type TimelinePage = Schemas["TimelinePage"];
export type TimelineEntry = Schemas["TimelineEntry"];
export type TimelineQuery = Schemas["TimelineQuery"];

export type InteractionClient = TimelineClient;
export type InteractionClientOptions = TimelineClientOptions;

export function createInteractionClient(options: InteractionClientOptions): InteractionClient {
  return createTimelineClient(options);
}
