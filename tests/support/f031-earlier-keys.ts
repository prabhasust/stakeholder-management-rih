// DEC-F031-PACK-01 (ruling B, 18 Dec 2026): earlier features' answer keys may gain F-031's new records, and nothing else. A check that
// compares an earlier key with the key at the base commit sets F-031's additions aside with `withoutF031Rows`, so every other entry
// still has to be equal. tests/integration/data-quality-earlier-keys.test.ts holds the guard that the additions are the only change.
import { rowIdOf } from "../../data/synthetic/hub-records";
import { isF031Item } from "./f031-pack-items";
import { recordsSeed } from "./register-pack";

/** The row ids of the records F-031 adds (PACK-DQ-*), read from the records seed. */
export function f031RowIds(): Set<string> {
  return new Set(recordsSeed().records.filter((record) => isF031Item(record.itemId)).flatMap((record) => {
    const id = rowIdOf(record.mockSeedForm);
    return id === undefined ? [] : [String(id)];
  }));
}

/**
 * True when an array element is an F-031 row id, or an object that is one of F-031's rows (one of its own properties holds the id).
 * Only the element itself is looked at, not what is nested inside it, so an earlier user's entry that lists an F-031 id stays an entry.
 */
const ITEM_ID = /PACK-DQ-\d{4}/;
const named = (text: string, ids: ReadonlySet<string>): boolean => ITEM_ID.test(text) || (text.match(/5eed[0-9a-f]{4}-0000-4000-8000-[0-9a-f]{12}/g) ?? []).some((id) => ids.has(id));
const mentions = (element: unknown, ids: ReadonlySet<string>): boolean => {
  if (typeof element === "string") return named(element, ids);
  if (typeof element !== "object" || element === null || Array.isArray(element)) return false;
  return Object.values(element).some((value) => typeof value === "string" && named(value, ids));
};

/** A copy of a key's JSON with every F-031 row removed from its arrays: bare ids, and entries that are one of F-031's rows. */
export function withoutF031Rows(value: unknown, ids: ReadonlySet<string> = f031RowIds()): unknown {
  return JSON.parse(JSON.stringify(value, (_name, inner) => {
    if (Array.isArray(inner)) return inner.filter((element) => !mentions(element, ids));
    // An object keyed by record id (a figure per organisation, say) loses the keys that name an F-031 row.
    if (typeof inner === "object" && inner !== null) return Object.fromEntries(Object.entries(inner).filter(([name]) => !named(name, ids)));
    return inner;
  }));
}
