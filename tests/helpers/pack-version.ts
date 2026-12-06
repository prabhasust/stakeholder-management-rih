// The pack version tests expect (F-028 T007; T-PACK-04, DEC-F028-01). The pack takes the next free minor version after
// the base it was built on, so a test works the new version out from the base and never writes it as a literal. When the
// branch is rebased onto a base that has already taken a later version, only BASE_PACK_VERSION changes here.

/** The pack version F-028 was built on (implementation-notes.md, T001). */
export const BASE_PACK_VERSION = "2.8.0";

/** The next minor version after `version`: 2.8.0 gives 2.9.0. */
export function nextMinorVersion(version: string): string {
  const [major, minor] = version.split(".");
  return `${major}.${Number(minor) + 1}.0`;
}

/**
 * The version `data/synthetic/config/pack.json` and every seed carry on this branch.
 * ASSUMPTION (G10 ruling on the T007 stop note, G4.yaml 7 Dec 2026): the bump is deferred to the rebase before G5, because
 * a new version changes the two directory seeds, which need a person's review record. Until then the branch stays at the
 * base version. At the rebase this becomes `nextMinorVersion(BASE_PACK_VERSION)` (or later, if F-050 has taken 2.9.0).
 */
export const PACK_VERSION = BASE_PACK_VERSION;
