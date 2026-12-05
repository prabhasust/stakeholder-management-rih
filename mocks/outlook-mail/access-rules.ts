// The Outlook mocks' copy of the access rules (FR-027, data-model §6). Early warning only, never proof (AGENTS.md):
//   OM-01 a user sees only the copies in their own mailbox or calendar (the store answers by owner);
//   OM-02 only a token this mock issued for a live run, of kind `delegated`;
//   OM-07 nothing above the target's class ceiling is taken in from the scenario engine;
// and who a person in an engine event is, as a seeded hub user. The calendar mock uses this file too.
import { readOutlookConfig } from "../../data/synthetic/mail-calendar-forms";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { listSeededUsers } from "../shared/persona";
import type { EngineEventItem, EngineEventPerson } from "../shared/engine-event";

/** OM-02: the token kind header must say `delegated`; anything else, absent included, is the wrong kind. */
export function isDelegatedKind(header: string | string[] | undefined): boolean {
  return header === "delegated";
}

/** OM-07, mail: nothing above `sensitive` (DEC-F017-15). */
export function isAboveMailCeiling(item: Pick<EngineEventItem, "sensitivity" | "dataClass">): boolean {
  return item.sensitivity === "restricted" || !["general", "general-personal", "sensitive"].includes(item.dataClass);
}

/** OM-07, calendar: nothing above `general-personal` (DEC-F017-15). */
export function isAboveCalendarCeiling(item: Pick<EngineEventItem, "sensitivity" | "dataClass">): boolean {
  return item.sensitivity !== "general" || !["general", "general-personal"].includes(item.dataClass);
}

const CAST_ADDRESS = /^(evo-\d{3})@evo-sim\.example$/i;
// F-043's simulation cast addresses its client people as `sim.engager01@…`: the first engager by user id, and so on.
const SIMULATION_ENGAGER_ADDRESS = /^sim\.engager(\d{2})@/i;

/** The seeded hub user an engine event's person stands for, or undefined for a government person or a stranger. */
export function seededUserOfPerson(person: Pick<EngineEventPerson, "personId" | "address">): string | undefined {
  const castToHubUser = readOutlookConfig().castToHubUser;
  const users = listSeededUsers();
  if (users.some((user) => user.personaId === person.personId)) return person.personId;
  // Own entries only: a person id such as `constructor` must match no cast person, not an inherited value.
  const castId = Object.hasOwn(castToHubUser, person.personId) ? person.personId : CAST_ADDRESS.exec(person.address)?.[1]?.toUpperCase();
  if (castId && Object.hasOwn(castToHubUser, castId)) return castToHubUser[castId];
  const engagerNumber = SIMULATION_ENGAGER_ADDRESS.exec(person.address)?.[1];
  if (engagerNumber) {
    // The persona key is on the pack-side user list only; the shared persona list does not carry it.
    const engagers = seededUsers().filter((user) => user.personaKey === "engager").map((user) => user.hubUserId).sort();
    return engagers[Number(engagerNumber) - 1];
  }
  return undefined;
}

/** Every seeded hub user id: each gets a token on a run the mock creates. */
export function seededUserIds(): string[] {
  return listSeededUsers().map((user) => user.personaId);
}
