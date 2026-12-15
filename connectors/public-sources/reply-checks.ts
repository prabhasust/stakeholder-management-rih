// What CON-15 checks in a reply before it hands anything on (FR-015, FR-016; ports contract "Per-item checks on a
// page"). First the shape of the page: `items` is a list and, on the two paged reads, `hasMore` is true or false. Then
// each element on its own against the item schema of the contract file the feeds mock serves. An element that fails is
// left out and reported by its position; an item seen earlier in the same reply is left out and reported as a
// duplicate. The others are returned, so one bad element never costs the caller its good neighbours.
// Reports name positions and item ids, never an element's content (it could be anything).
import { loadOpenApiContract, type OpenApiContract } from "../shared/openapi-contract";
import { publicFeedsContractPath } from "./mapping";
import type { ReadReport } from "./port";

/** The contract schema each element of a page is checked against. */
export type ItemSchemaName = "DirectoryChange" | "PolicyItem" | "Consultation";

export interface PageShape {
  items: unknown[];
  hasMore: boolean;
}

/**
 * The page, or `undefined` when its shape is wrong: not an object, `items` not a list, or (when the read pages)
 * `hasMore` not a boolean. A snapshot read (the open consultations) has no `hasMore`; it is reported as false.
 */
export function pageShapeOf(body: unknown, isPaged: boolean): PageShape | undefined {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return undefined;
  const { items, hasMore } = body as { items?: unknown; hasMore?: unknown };
  if (!Array.isArray(items)) return undefined;
  if (!isPaged) return { items, hasMore: false };
  if (typeof hasMore !== "boolean") return undefined;
  return { items, hasMore };
}

export interface CheckedElements<Wire> {
  /** The elements that fit the schema and were not seen earlier in the reply, in reply order. */
  accepted: Wire[];
  duplicates: ReadReport["duplicates"];
  rejected: ReadReport["rejected"];
}

let feedsContract: OpenApiContract | undefined;

/** The contract is read once: the connector and its mock load the same file (SIM-CON-03). */
function contract(): OpenApiContract {
  feedsContract ??= loadOpenApiContract(publicFeedsContractPath);
  return feedsContract;
}

/**
 * Checks each element of a page on its own. `position` in the report is the element's index in the reply's `items`.
 * An element that fails the schema is checked for nothing else, because its `itemId` cannot be trusted.
 */
export function checkElements<Wire extends { itemId: string }>(items: readonly unknown[], schemaName: ItemSchemaName): CheckedElements<Wire> {
  const checked: CheckedElements<Wire> = { accepted: [], duplicates: [], rejected: [] };
  const seenIds = new Set<string>();
  items.forEach((element, position) => {
    if (contract().validate(schemaName, element).length > 0) {
      checked.rejected.push({ position, reason: "bad_data" });
      return;
    }
    const wire = element as Wire;
    if (seenIds.has(wire.itemId)) {
      checked.duplicates.push({ itemId: wire.itemId, position });
      return;
    }
    seenIds.add(wire.itemId);
    checked.accepted.push(wire);
  });
  return checked;
}

/** True when the reply had elements and every one failed the schema: there is nothing to move the position by (FR-017). */
export const isEveryElementRejected = (itemCount: number, checked: CheckedElements<unknown>): boolean =>
  itemCount > 0 && checked.rejected.length === itemCount;
