// Seed access check for the flows mock (SIM-MCK-16, FR-014). A copy of the access rule, so it is early
// warning only (NFR-INT-11): evidence for access rules comes from the real services.
// Named in plan.md so later mock features reuse it, or move it to mocks/shared/ by a change request.

export interface SeedItemAccess {
  permittedViewers: readonly string[];
}

/** A persona sees a seeded item only when the item names it as a permitted viewer. */
export function canViewSeedItem(item: SeedItemAccess, personaId: string): boolean {
  return item.permittedViewers.includes(personaId);
}
