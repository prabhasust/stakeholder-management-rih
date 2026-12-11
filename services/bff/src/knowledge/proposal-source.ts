// F-033 T085 (FR-024, FR-026, DEC-F033-01, ADR-F033-06): the seam through which proposals come from a session transcript.
// No AI service, model or agent is built here. The seam is UNBOUND as shipped and answers `ai_unavailable`; F-020's proposal path is
// bound to it by a later feature, after F-020 has merged. Until then a test binds its own source (tests/support/proposal-source.ts).
// The transcript handed to a source is untrusted text (FR-025): a source returns proposals and nothing else, and nothing in the text
// can make the hub accept, change or reveal anything.

/** The kinds a proposal can be (data-model §3.2). */
export type ProposalKind = "person" | "interaction" | "issue" | "state-of-play";

/** What a proposal's values hold: the contract's `proposedValues` (at most 40 properties, each a small value or a list). */
export type ProposedValues = Record<string, string | number | boolean | null | string[]>;

/** One thing the source proposes, with the passage of the transcript it came from (FS-AIG-03). */
export interface ProposedItem {
  proposalKind: ProposalKind;
  proposedValues: ProposedValues;
  sourcePassage: string;
}

export type ProposalAnswer =
  | { ok: true; items: readonly ProposedItem[] }
  /** The AI is down, or its usage cap is reached: the same answer to the person (FR-026). */
  | { ok: false; reason: "ai_unavailable" | "cap_reached" };

export interface ProposalSource {
  /** The proposals for a transcript. It may not write, send or read anything of the hub's. */
  proposalsFor(input: { sessionId: string; transcript: string }): Promise<ProposalAnswer>;
}

/** The seam as shipped: no AI is bound, so there is nothing to ask. */
export const unboundProposalSource: ProposalSource = {
  proposalsFor: async () => ({ ok: false, reason: "ai_unavailable" }),
};

let bound: ProposalSource | undefined;

/** Binds a source (a later feature's, or a test's); `undefined` unbinds it. */
export function bindProposalSource(source: ProposalSource | undefined): void {
  bound = source;
}

/** The source in force: the bound one, or the unbound seam. */
export function boundProposalSource(): ProposalSource {
  return bound ?? unboundProposalSource;
}
