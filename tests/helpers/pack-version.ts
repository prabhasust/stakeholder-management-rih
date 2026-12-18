// The pack version tests expect (F-028 T007; T-PACK-04, DEC-F028-01). The pack takes the next free minor version after
// the base it was built on, so a test works the new version out from the base and never writes it as a literal. When the
// branch is rebased onto a base that has already taken a later version, only BASE_PACK_VERSION changes here.

/**
 * The last version already taken: F-034 holds 2.29.0 on the base (merged 12 Dec, after F-035's 2.27.0), so F-015, which
 * lands last, takes the next, 2.30.0 (was 2.13.0 at plan, then 2.21.0, 2.25.0 and 2.28.0). The number is final only when the
 * base is merged at the code gate.
 */
export const BASE_PACK_VERSION = "2.31.0";
// F-031 (FR-027, DEC-F031-10): F-031 takes the next minor after F-015's 2.30.0, so the pack and every seed are 2.31.0.

/** The next minor version after `version`: 2.8.0 gives 2.9.0. */
export function nextMinorVersion(version: string): string {
  const [major, minor] = version.split(".");
  return `${major}.${Number(minor) + 1}.0`;
}

/** The version `data/synthetic/config/pack.json` and every seed carry on this branch. */
export const PACK_VERSION = nextMinorVersion(BASE_PACK_VERSION);
