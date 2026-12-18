// F-015 T014: the answer key names records, people and roles by item id and role name; the hub knows them by id.
// This reads the records seed (SYS-006) to turn one into the other. Test-only.
import { readFileSync } from "node:fs";
import { rowIdOf } from "../../data/synthetic/hub-records";

const PACK_PATH = "data/synthetic/seeds/sys-006.json";

interface PackItem { itemId: string; mockSeedForm?: Record<string, unknown> }

let itemIds: Map<string, string> | undefined;
let roleIds: Map<string, string> | undefined;
let forms: Map<string, Record<string, unknown>> | undefined;

function load(): void {
  if (itemIds !== undefined) return;
  itemIds = new Map();
  roleIds = new Map();
  forms = new Map();
  const items = (JSON.parse(readFileSync(PACK_PATH, "utf8")) as { records: PackItem[] }).records;
  for (const item of items) {
    if (item.mockSeedForm === undefined) continue;
    forms.set(item.itemId, item.mockSeedForm);
    const id = rowIdOf(item.mockSeedForm);
    if (id === undefined) continue;
    itemIds.set(item.itemId, id.toLowerCase());
    if (item.mockSeedForm["@srih.entitySet"] === "srih_roles") roleIds.set(String(item.mockSeedForm.srih_name), id.toLowerCase());
  }
}

/** The hub id of the seed row an item id names (a person, record or organisation). */
export function hubIdOfItem(itemId: string): string {
  load();
  const found = itemIds!.get(itemId);
  if (found === undefined) throw new Error(`role-lens-test-unknown-item ${itemId}`);
  return found;
}

/** The hub id of a role the key names by its name. */
export function hubIdOfRole(name: string): string {
  load();
  const found = roleIds!.get(name);
  if (found === undefined) throw new Error(`role-lens-test-unknown-role ${name}`);
  return found;
}

export interface KeyChoice { internalRole?: string; externalRole?: string }

/** A key choice (role names) as the ids a door takes. */
export function lensOfChoice(choice: KeyChoice): KeyChoice {
  return {
    ...(choice.internalRole === undefined ? {} : { internalRole: hubIdOfRole(choice.internalRole) }),
    ...(choice.externalRole === undefined ? {} : { externalRole: hubIdOfRole(choice.externalRole) }),
  };
}

/** Tells `hubIdOfItem` the ids of rows made in memory at test time (the volume rows), so the key's item ids resolve. */
export function knowItems(items: ReadonlyArray<{ itemId: string; mockSeedForm: Record<string, unknown> }>): void {
  load();
  for (const item of items) {
    const id = rowIdOf(item.mockSeedForm);
    if (id !== undefined) itemIds!.set(item.itemId, id.toLowerCase());
  }
}

/** The organisation a seeded person belongs to. */
export function organisationOfPersonItem(personItemId: string): string {
  load();
  return String(forms!.get(personItemId)?._parentcustomerid_value ?? "").toLowerCase();
}
