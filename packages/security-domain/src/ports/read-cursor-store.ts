import type { CursorUpdate, PamFeed, ReadCursor } from "./records";

/** Where the hub stopped reading each privileged access list (D-CUR). Working state; nothing is deleted. */
export interface ReadCursorStore {
  read(feed: PamFeed): Promise<ReadCursor | undefined>;
  /** Changes only `cursor` and `updatedAt`; refuses any other key, `feed` included. */
  save(feed: PamFeed, update: CursorUpdate): Promise<void>;
}
