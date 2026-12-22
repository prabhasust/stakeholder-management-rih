// The one table of caps for a briefing pack (F-030 data-model section 3 "Caps"; research R-15; DEC-F030-17).
// The pack builder, the seal, the contract test and the tests all import this file, so a number is written once. The pack
// caps are interim (DEC-F030-19): if the owner chooses another design, this file and its tests change together.

/** The eight sections of a pack, in the order the page shows them. */
export const SECTION_IDS = [
  "relationship-history", "key-contacts", "current-issues", "risks", "approved-positions", "open-commitments", "recent-interactions", "points-to-note",
] as const;
export type SectionId = (typeof SECTION_IDS)[number];

export const CAPS = {
  /** What the service reads to build one pack (paged with the store's cursor). */
  read: {
    linksPerPerson: 500,
    interactions: 400,
    /** Per artefact kind: issue, risk, position, commitment, contact, assignment. */
    recordsPerKind: 200,
    invitees: 50,
    meetings: 50,
    roleIds: 20,
    /** Candidate source ids sent to the assistant. */
    candidateSources: 400,
  },
  /** What the pack and its seal hold. They keep the seal inside its limit. */
  packLines: 160,
  /** Lines in each section. They add up to `packLines`. */
  sectionLines: {
    "relationship-history": 6, "key-contacts": 20, "current-issues": 15, "risks": 15,
    "approved-positions": 15, "open-commitments": 20, "recent-interactions": 45, "points-to-note": 24,
  } satisfies Record<SectionId, number>,
  citationsPerLine: 10,
  /** Distinct record ids in `drawnOn`. */
  drawnOn: 350,
  /** AI lines in a pack, so `confirmedTexts` is at most this many too. */
  aiLines: 8,
  /** Characters of a line's text; a position body is quoted whole, up to the version body's own limit. */
  lineText: 2000,
  positionBodyText: 20000,
  editedAiText: 2000,
  /** The longest seal, in characters. The worst case worked out in data-model section 6 is 60,807. */
  seal: 61000,
  /** Request body limits in characters, per operation; over them the answer is 413 `too_large`. */
  bodies: { generate: 4000, action: 70000, review: 70000, export: 100000 },
  fileBytes: 20 * 1024 * 1024,
} as const;
