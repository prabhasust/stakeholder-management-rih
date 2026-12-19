// The Teams mock's copy of the access rules (teams-mock.md section 4). Early warning only, never proof (AGENTS.md):
//   TM-01 only a token this mock issued for a live run, of kind `service` (checked in server.ts with isServiceKind);
//   TM-02 a notification is held under its recipient and seen only by them (the store answers by recipient);
//   TM-03 the recipient must be a tenant user: a seeded hub user is one, a guest is refused, anyone else is not found;
//   TM-07 a meeting taken in from the scenario engine is at or below `general`.
import { seededUsers } from "../../data/synthetic/seeded-users";

/**
 * The one guest the mock knows, so TM-03's refusal of a guest can be tested. A fixed synthetic id that no seeded hub user
 * holds. (The seed names hub users only; it holds no guest.)
 */
export const SIMULATED_GUEST_USER_ID = "00000000-0000-4000-8000-0000000f0032";

/** TM-01: the token kind header must say `service`; anything else, absent included, is the wrong kind. */
export function isServiceKind(header: string | string[] | undefined): boolean {
  return header === "service";
}

export type RecipientStanding = "tenant-user" | "guest" | "not-in-tenant";

/** TM-03: who a recipient id is, to the tenant. */
export function standingOf(userId: string): RecipientStanding {
  if (seededUsers().some((user) => user.hubUserId === userId)) return "tenant-user";
  return userId === SIMULATED_GUEST_USER_ID ? "guest" : "not-in-tenant";
}

/** Every seeded hub user id: the tenant users. */
export function tenantUserIds(): string[] {
  return seededUsers().map((user) => user.hubUserId);
}

/** TM-07: only an item at `general` in sensitivity and data class is taken in; anything above is refused, never held. */
export function isAboveMeetingCeiling(item: { sensitivity: string; dataClass: string }): boolean {
  return item.sensitivity !== "general" || item.dataClass !== "general";
}
