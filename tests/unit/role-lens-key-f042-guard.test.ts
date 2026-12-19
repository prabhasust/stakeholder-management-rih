// F-042 (DEC-F031-PACK-01, "page follows position"): the role lens answer key of F-015 may gain F-042's one commitment, the own-G
// test commitment, and nothing else. This guard proves it: take the key as it is now, strip that one id from every list, and the
// rest must hash to the key at the last F-042 commit that fixed it (the hash below). A new, removed or moved earlier id changes the hash and fails here.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { F042_OWN_G_ITEM_ID } from "../support/f042-added-rows";

const KEY_PATH = "data/synthetic/answer-key/role-lens-answer-key.json";
/**
 * SHA-256 of the key file, with the own-G id taken out, as it stands at the last F-042 commit. It is a snapshot, not the base key's hash:
 * the base key (7ceccb8984) lacks F-031's PACK-DQ ids, which the merge of the base added. The earlier-keys test checks the key against
 * the base; this guard checks that F-042 adds nothing but its own id after this point.
 */
const BASE_KEY_SHA256 = "0ea845db49f9ce3788e7419a1476fd91e2ced9a51018b43136be694503f1ea4f";

/** Takes the id out of every array that lists it, wherever the array is. Everything else is left as it is. */
function withoutId(value: unknown, id: string): unknown {
  if (Array.isArray(value)) return value.filter((entry) => entry !== id).map((entry) => withoutId(entry, id));
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([name, inner]) => [name, withoutId(inner, id)]));
  }
  return value;
}

describe("the role lens answer key gains F-042's own-G commitment and nothing else", () => {
  const text = readFileSync(KEY_PATH, "utf8");

  it("lists the own-G commitment on at least one surface", () => {
    expect(text).toContain(`"${F042_OWN_G_ITEM_ID}"`);
  });

  it("is the base key once that one id is taken out", () => {
    const stripped = `${JSON.stringify(withoutId(JSON.parse(text), F042_OWN_G_ITEM_ID))}\n`;
    expect(createHash("sha256").update(stripped).digest("hex")).toBe(BASE_KEY_SHA256);
  });
});
