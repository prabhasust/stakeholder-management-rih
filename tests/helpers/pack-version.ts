// The pack version tests expect (F-028 T007; T-PACK-04, DEC-F028-01). The pack takes the next free minor version after
// the base it was built on, so a test works the new version out from the base and never writes it as a literal. When the
// branch is rebased onto a base that has already taken a later version, only BASE_PACK_VERSION changes here.

/**
 * The last version already taken on the base: F-026 holds 2.18.0 (merged after F-025). F-024 merges into the base before
 * F-027 and takes 2.19.0, so F-027 takes the one after that, 2.20.0 (PACK_VERSION below skips F-024's version).
 */
export const BASE_PACK_VERSION = "2.18.0";

/** The next minor version after `version`: 2.8.0 gives 2.9.0. */
export function nextMinorVersion(version: string): string {
  const [major, minor] = version.split(".");
  return `${major}.${Number(minor) + 1}.0`;
}

/**
 * The version `data/synthetic/config/pack.json` and every seed carry on this branch: two minors above the base, because
 * 2.19.0 is kept for F-024. Once F-024 is on the base, BASE_PACK_VERSION becomes 2.19.0 and this goes back to one step.
 */
export const PACK_VERSION = nextMinorVersion(nextMinorVersion(BASE_PACK_VERSION));
