// Where the hub stopped reading each privileged access list, kept in Dataverse through CON-08 (T107; FR-003, FR-008).
// Working state, not an audit record: one row for each feed; only `cursor` and `updatedAt` change; nothing is
// deleted. The store refuses a change of the feed as well (RS-14).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { PamFeed, ReadCursor, ReadCursorStore } from "../../../../packages/security-domain/src/ports";
import { createdOrAlreadyThere, findOne, refuseOtherColumns, unwrap, type DataverseAdapterDependencies } from "./dataverse-store-call";

const CURSOR_COLUMNS = ["cursor", "updatedAt"];
const FIELDS = ["feed", "cursor", "updatedAt"];

function cursorFromRow(row: StoredRecord): ReadCursor {
  return {
    feed: row.feed as PamFeed,
    // An absent cursor is a null column in the store and `undefined` in the hub.
    cursor: (row.cursor as string | null | undefined) ?? undefined,
    updatedAt: row.updatedAt as string,
  };
}

export function createDataverseReadCursorStore(deps: DataverseAdapterDependencies): ReadCursorStore {
  const findRow = (feed: PamFeed) => findOne(deps, "read-cursor", { feed }, FIELDS);

  return {
    async read(feed) {
      const row = await findRow(feed);
      return row === undefined ? undefined : cursorFromRow(row);
    },

    async save(feed, update) {
      refuseOtherColumns(update, CURSOR_COLUMNS, "cursor");
      let row = await findRow(feed);
      if (row === undefined) {
        const fields: Record<string, unknown> = { feed, updatedAt: update.updatedAt };
        if (update.cursor !== undefined) fields.cursor = update.cursor;
        // If another writer made the row after we looked, the store refuses this create (alternate key on `feed`).
        // Then the row is there to change, so we change it instead of making a second one.
        if (createdOrAlreadyThere(await deps.port.createRecord(deps.callContext(), "read-cursor", fields))) return;
        row = await findRow(feed);
        if (row === undefined) throw new Error("cursor: the store refused the new row but holds none for this feed");
      }
      // A null clears the stored cursor, as a refused cursor must be cleared (D-CUR-400).
      unwrap(await deps.port.updateRecord(deps.callContext(), "read-cursor", row.id, row.version, {
        cursor: update.cursor ?? null, updatedAt: update.updatedAt,
      }));
    },
  };
}
