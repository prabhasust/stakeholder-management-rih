// F-033 T084: how a list door of an area pages (the contract's `pageSize` and `cursor`). The same three steps the migration doors
// take: the page size (1 to 100, or the user's default), where a page starts (the cursor holds the offset, and only a cursor issued for
// this same query is taken), and the cursor for the next page.
import type { RegisterReader } from "../register/register-reads";
import { issueCursor, readCursor } from "./record-cursor";
import type { AreaDoorCall, AreaDoorServices } from "./area-doors";
import type { RegisterDoorOutcome } from "./register-door-call";
import { refused } from "./register-write-doors";

const MAX_PAGE_SIZE = 100;

export const isOutcome = (value: unknown): value is RegisterDoorOutcome => typeof value === "object" && value !== null && "kind" in value;

/** The page size of a list: the request's `pageSize` (1 to 100) or the user's default. */
export async function pageSizeOf(reader: RegisterReader, call: AreaDoorCall): Promise<number | RegisterDoorOutcome> {
  const sent = call.query.get("pageSize");
  if (sent === null) return Math.min(await reader.defaultPageSize(), MAX_PAGE_SIZE);
  return /^\d{1,3}$/.test(sent) && Number(sent) >= 1 && Number(sent) <= MAX_PAGE_SIZE ? Number(sent) : refused("pageSize");
}

/** Where a page starts, or the 400 for a cursor that was not issued for this query. */
export function startOf(services: AreaDoorServices, call: AreaDoorCall, bound: Record<string, unknown>): number | RegisterDoorOutcome {
  const cursor = call.query.get("cursor");
  if (cursor === null) return 0;
  const text = services.cursorKey === undefined ? undefined : readCursor(services.cursorKey, cursor, bound);
  return text === undefined || !/^\d{1,5}$/.test(text) ? refused("cursor") : Number(text);
}

/** The cursor for the page after this one; none when this was the last. */
export const nextCursorOf = (services: AreaDoorServices, next: number, total: number, bound: Record<string, unknown>): string | undefined =>
  next < total && services.cursorKey !== undefined ? issueCursor(services.cursorKey, String(next), bound) : undefined;

/** A door that takes no query string: any property is refused by name. */
export function noQuery(call: AreaDoorCall): RegisterDoorOutcome | undefined {
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  return undefined;
}
