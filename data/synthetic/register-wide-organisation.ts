// F-014 T015 (TS-39; NFR-001, NFR-PERF-02): the performance suite's wide organisation, built by the pack generator's
// code at the suite's setup and never written to the committed Local pack (whose counts stay as they are).
// One organisation in the network scope at `general`, with more people than the organisation page's roll-up cap
// (300), so the page must say `rollUpComplete: false` and stay within its store-call budget.
//
// The bodies are the register doors' `OrganisationCreate` and `PersonCreate` (contracts/register-bff.openapi.yaml),
// so the suite makes the organisation the way a user would. The creating user becomes the primary owner (FR-014).
//
// No new name is invented: the organisation takes an existing register organisation's name with "(performance copy)",
// and each person takes a seeded external person's given and family name with a number, so nothing new needs
// screening or a writing-audit entry (WVR-002). SIMULATED DATA.

/** More than the roll-up cap of 300 people (3 pages of 100). */
export const WIDE_ORGANISATION_PEOPLE = 320;

/** The reference values an organisation record must hold (taken from a seeded organisation). */
export interface OrganisationReferences { group: string; organisationType: string; organisationStatus: string }

interface NameSource { givenName: string; familyName: string }

export interface WideOrganisationPlan {
  /** The `createOrganisation` body. */
  organisation: Record<string, unknown>;
  /** Each person's `createPerson` body, once the organisation's id is known. */
  people: (organisationId: string) => Array<Record<string, unknown>>;
}

const PLACEMENT = { scope: "network", sensitivity: "general" } as const;

/**
 * The wide organisation's request bodies, from a seeded organisation's name and references and the seeded people's names.
 * @param organisationName the name of a register organisation in the records seed
 * @param references that organisation's group, type and status reference values
 * @param names seeded external people's given and family names, cycled
 */
export function wideOrganisationPlan(organisationName: string, references: OrganisationReferences, names: readonly NameSource[]): WideOrganisationPlan {
  if (names.length === 0) throw new Error("wide-organisation-no-names");
  return {
    organisation: { name: `${organisationName} (performance copy)`, ...references, ...PLACEMENT },
    people: (organisationId) => Array.from({ length: WIDE_ORGANISATION_PEOPLE }, (_, index) => {
      const name = names[index % names.length];
      return {
        givenName: name.givenName,
        familyName: `${name.familyName} ${String(index + 1).padStart(3, "0")}`,
        organisation: organisationId,
        ...PLACEMENT,
      };
    }),
  };
}
