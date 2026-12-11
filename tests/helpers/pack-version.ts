// The pack version tests expect (F-028 T007; T-PACK-04, DEC-F028-01). The pack takes the next free minor version after
// the base it was built on, so a test works the new version out from the base and never writes it as a literal. When the
// branch is rebased onto a base that has already taken a later version, only BASE_PACK_VERSION changes here.

/**
 * The last version already taken: F-020 holds 2.23.0 and F-033 holds 2.24.0 on the base (merged 11 Dec); F-035 also
 * takes 2.24.0 and F-015 takes 2.25.0, so F-034 takes the next, 2.26.0 (was 2.19.0, DEC-F034-01). The number is final
 * only when the base is merged at the code gate.
 */
export const BASE_PACK_VERSION = "2.25.0";

/** The next minor version after `version`: 2.8.0 gives 2.9.0. */
export function nextMinorVersion(version: string): string {
  const [major, minor] = version.split(".");
  return `${major}.${Number(minor) + 1}.0`;
}

/** The version `data/synthetic/config/pack.json` and every seed carry on this branch. */
export const PACK_VERSION = nextMinorVersion(BASE_PACK_VERSION);
