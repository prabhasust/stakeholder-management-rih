// The hub-group check (FR-034, FS-ACC-01, NFR-ARC-10). Which groups count as hub groups is a profile setting,
// never code. A token with no `groups` claim never counts as holding a group: Entra ID leaves the claim out when
// the account is in too many groups, and the safe reading of "we cannot tell" is "not allowed".

export type HubGroupDecision = "holds_hub_group" | "no_hub_group" | "group_claim_missing";

/** Compares the token's groups with the profile's hub groups. */
export function checkHubGroups(tokenGroups: readonly string[] | undefined, hubGroupIds: readonly string[]): HubGroupDecision {
  if (tokenGroups === undefined) return "group_claim_missing";
  return tokenGroups.some((groupId) => hubGroupIds.includes(groupId)) ? "holds_hub_group" : "no_hub_group";
}

/** The hub groups a user holds, in the order the profile lists them. The caller has already checked there is one. */
export function hubGroupsHeldBy(tokenGroups: readonly string[], hubGroupIds: readonly string[]): string[] {
  return hubGroupIds.filter((groupId) => tokenGroups.includes(groupId));
}
