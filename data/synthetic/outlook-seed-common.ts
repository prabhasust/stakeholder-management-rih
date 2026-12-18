// F-017 (CR-F017-01, ADR-F017-04): what the mail half (mail-forms.ts) and the calendar half (calendar-forms.ts) of the
// Outlook seed derivation share: the two targets, the seed record shape, people's addresses and names, the owners of a
// copy, plants and the pack's time. Split out of mail-calendar-forms.ts at the code gate (pr feedback 1 item e), so
// neither half imports the other.
import { createHash } from "node:crypto";
import type { PackItem, SyntheticPerson } from "./types";

export const MAIL_TARGET = "SYS-002";
export const CALENDAR_TARGET = "SYS-021";

/** The two addresses a simulated person may have (SYN-SAF-02): Evoenergy people and government people. */
const EVO_DOMAIN = "evo-sim.example";
const GOV_DOMAIN = "gov-sim.example";

/** Microsoft Graph's own id style is opaque; the mock's ids only need to be stable and allowed by GraphId. */
export const GRAPH_ID_PREFIX = "AAMkAD-";

/** A plant a seed record carries (mail and calendar seed schemas, `plant`). */
export interface OutlookPlant {
  kind: "access-plant" | "canary" | "injection-trap";
  id: string;
  hiddenFromUserId?: string;
}

/** Everything the derivation needs that is not on the pack item itself. */
export interface OutlookSeedContext {
  calendarAnchorT: string;
  persons: readonly Pick<SyntheticPerson, "personId" | "inventedName" | "personKind">[];
  /** Evoenergy cast person id → seeded hub user id (config pack.json `outlook.castToHubUser`). */
  castToHubUser: Readonly<Record<string, string>>;
  /** Canary and trap ids by the pack item they sit in. */
  canaryIds: ReadonlyMap<string, string>;
  trapIds: ReadonlyMap<string, string>;
}

/** A seed record of sys-002 or sys-021 (the record shape of both seed schemas). */
export interface OutlookSeedRecord {
  itemId: string;
  ownerUserId: string;
  scope: string;
  sensitivity: string;
  dataClass: string;
  responsiblePersonId: string;
  permittedViewers: string[];
  dateOffset: number;
  rebasingRuleId: string;
  simulatedMarking: true;
  sentiment: null;
  plant?: OutlookPlant;
  mockSeedForm: Record<string, unknown>;
  realInterfaceForm: Record<string, unknown>;
}

/** A small stable number from a text, so a default (time of day) is the same on every run. */
export function stableNumber(text: string): number {
  return createHash("sha256").update(text).digest().readUInt16BE(0);
}

export function personIdsOf(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

export function domainOf(personId: string): string {
  return personId.startsWith("EVO-") ? EVO_DOMAIN : GOV_DOMAIN;
}

export function addressOf(personId: string): string {
  return `${personId.toLowerCase()}@${domainOf(personId)}`;
}

function nameOf(context: OutlookSeedContext, personId: string): string {
  const person = context.persons.find((candidate) => candidate.personId === personId);
  if (!person) throw new Error(`pack-check-failed outlook-unknown-person ${personId}`);
  return person.inventedName;
}

/**
 * A person in Graph's `recipient` form: invented name and simulated address. An item may give a person's address
 * (F-018: a work email the register holds, or a unit's shared one); otherwise it is the plain cast address.
 */
export function recipient(context: OutlookSeedContext, personId: string, address: string = addressOf(personId)) {
  return { emailAddress: { name: nameOf(context, personId), address } };
}

/** The seeded hub users whose mailbox or calendar holds a copy: one per Evoenergy person named, in order. */
export function ownersOf(personIds: readonly string[], context: OutlookSeedContext): Array<{ personId: string; userId: string }> {
  const evoenergy = [...new Set(personIds.filter((personId) => personId.startsWith("EVO-")))];
  const owners = evoenergy.map((personId) => ({ personId, userId: context.castToHubUser[personId] }));
  const unmapped = owners.find((owner) => !owner.userId);
  if (unmapped) throw new Error(`pack-check-failed outlook-cast-to-hub-user ${unmapped.personId}`);
  if (owners.length === 0) throw new Error("pack-check-failed outlook-no-owner");
  return owners;
}

/** The record id of one owner's copy: the pack item id and the owner's cast number, as in `SRC-006-U003`. */
export function recordIdOf(itemId: string, ownerPersonId: string): string {
  return `${itemId}-U${ownerPersonId.slice(4)}`;
}

export function plantOf(item: PackItem, context: OutlookSeedContext): OutlookPlant | undefined {
  if (item.plant?.plantKind === "access") {
    // The access plant is in EVO-001's mailbox or calendar and is hidden from EVO-002's user (both seeded engagers).
    return { kind: "access-plant", id: item.plant.plantId, hiddenFromUserId: context.castToHubUser["EVO-002"] };
  }
  const canaryId = context.canaryIds.get(item.itemId);
  if (canaryId) return { kind: "canary", id: canaryId };
  const trapId = context.trapIds.get(item.itemId);
  if (trapId) return { kind: "injection-trap", id: trapId };
  return undefined;
}

/** Midnight UTC of the anchor day, plus days and minutes: the pack's time before the mock re-bases it. */
export function instantOf(context: OutlookSeedContext, dayOffset: number, minuteOffset: number): Date {
  const anchor = Date.parse(`${context.calendarAnchorT}T00:00:00Z`);
  return new Date(anchor + dayOffset * 86_400_000 + minuteOffset * 60_000);
}

/** The fields every seed record of either target shares, for one owner's copy of a pack item. */
export function commonRecordFields(item: PackItem, recordId: string, ownerUserId: string) {
  return {
    itemId: recordId,
    ownerUserId,
    scope: item.scope,
    sensitivity: item.sensitivity,
    dataClass: item.dataClass ?? "general",
    responsiblePersonId: ownerUserId,
    permittedViewers: [ownerUserId],
    dateOffset: item.dateOffsetDays,
    rebasingRuleId: item.rebasingRuleId ?? "rebasing-t",
    simulatedMarking: true as const,
    sentiment: null,
  };
}
