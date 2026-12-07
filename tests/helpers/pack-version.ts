// The pack version tests expect (F-028 T007; T-PACK-04, DEC-F028-01). The pack takes the next free minor version after
// the base it was built on, so a test works the new version out from the base and never writes it as a literal. When the
// branch is rebased onto a base that has already taken a later version, only BASE_PACK_VERSION changes here.

/** The pack version F-051 builds on: the one F-028 left on the base. */
export const BASE_PACK_VERSION = "2.10.0";

/** The next minor version after `version`: 2.8.0 gives 2.9.0. */
export function nextMinorVersion(version: string): string {
  const [major, minor] = version.split(".");
  return `${major}.${Number(minor) + 1}.0`;
}

/**
 * The version `data/synthetic/config/pack.json` and every seed carry on this branch.
 * Source (F-051 pr feedback 2 section 2, 7 Dec 2026): F-028 took 2.10.0 on the base, so F-051 takes the next minor, 2.11.0.
 */
export const PACK_VERSION = BASE_PACK_VERSION; // TEMPORARY F-023: build on the reviewed 2.10.0 seeds; restored by T018
