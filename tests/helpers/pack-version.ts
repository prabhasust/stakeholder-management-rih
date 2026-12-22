// The pack version tests expect (F-028 T007; T-PACK-04, DEC-F028-01). The pack takes the next free minor version after
// the base it was built on, so a test works the new version out from the base and never writes it as a literal. When the
// branch is rebased onto a base that has already taken a later version, only BASE_PACK_VERSION changes here.

/**
 * The last version already taken: F-034 holds 2.29.0 on the base (merged 12 Dec, after F-035's 2.27.0), so F-015, which
 * lands last, takes the next, 2.30.0 (was 2.13.0 at plan, then 2.21.0, 2.25.0 and 2.28.0). The number is final only when the
 * base is merged at the code gate.
 *
 * F-022 (T023, DEC-F022-02): F-015's 2.30.0 is on this base, so F-022 takes the next free minor, 2.31.0. Re-check it against the
 * other branches when the base is merged.
 *
 * F-042 (T035, DEC-F042-01): the base holds 2.31.0 (F-022), so F-042 takes the next free minor, 2.32.0. F-030 and F-031 also
 * take 2.32.0 on their branches; the second to merge renumbers at merge-step (G10 decision of 18 Dec 2026).
 *
 * F-039 (T061, DEC-F039-08): F-022's 2.31.0 is on this base (`data/synthetic/config/pack.json` at the start of F-039), so F-039 takes the
 * next free minor, 2.32.0. Re-check it against the other branches when the base is merged.
 *
 * F-032 (T031, DEC-F032-13): F-022's 2.31.0 was on F-032's base, so F-032 took the next free minor, 2.32.0, on its branch.
 *
 * F-045 (T034, DEC-F045-12): F-022's 2.31.0 was on its base, so F-045 first took 2.32.0. F-031 (2.32.0), F-042 (2.33.0),
 * F-039 (2.34.0), F-030 (2.35.0) and F-032 (2.36.0) reached the base first, so F-045 renumbered to the next free minor, 2.37.0,
 * at merge-step.
 */
export const BASE_PACK_VERSION = "2.37.0";
// F-031 (FR-027, DEC-F031-10): the base held 2.31.0 (F-022 took it), so F-031 took the next free minor, 2.32.0
// (sdd-cloud merge-step renumber, 18 Dec 2026).
// F-042: F-031 took 2.32.0 on the base first, so F-042 renumbered to the next free minor, 2.33.0, at merge-step.
// F-039: F-042 took 2.33.0 on the base first, so F-039 renumbered to the next free minor, 2.34.0, at merge-step.
// F-030 (T011, FR-029): the base now holds 2.34.0 (F-031 took 2.32.0, F-042 2.33.0 and F-039 2.34.0), so F-030 renumbered to the
// next free minor, 2.35.0, at merge-step. Re-check when the base is merged again at the code gate.
// F-032: F-031 took 2.32.0, F-042 2.33.0, F-039 2.34.0 and F-030 2.35.0 on the base first; F-030 took 2.35.0, so F-032 renumbered
// to the next free minor, 2.36.0, at merge-step.
// F-045: F-032's 2.36.0 is on the base, so F-045 takes the next free minor, 2.37.0 (sdd-cloud merge-step renumber).
// Re-check when the base is merged again at the code gate.
// F-029 (T011, DEC-F029-01): F-045's 2.37.0 is on the base, so F-029 takes the next free minor, 2.38.0 (sdd-cloud merge-step renumber).

/** The next minor version after `version`: 2.8.0 gives 2.9.0. */
export function nextMinorVersion(version: string): string {
  const [major, minor] = version.split(".");
  return `${major}.${Number(minor) + 1}.0`;
}

/** The version `data/synthetic/config/pack.json` and every seed carry on this branch. */
export const PACK_VERSION = nextMinorVersion(BASE_PACK_VERSION);
