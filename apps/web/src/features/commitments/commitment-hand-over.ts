// What a new commitment starts with when it is opened from somewhere else (F-021 FR-003, UI-02 S-4): the interaction it
// follows from and the people to link, each with the role they held there. It is held in memory, never in the address, so
// only a record id is ever in a URL. The form reads it when it opens and clears it when it closes.

export interface StartingPerson {
  personId: string;
  displayName: string;
  /** The role the person held on the interaction; empty when the person comes from a timeline and has none yet. */
  roleId: string;
  roleName: string;
}

export interface CommitmentStart {
  sourceInteractionId?: string;
  /** The subject of the interaction, shown as the source. */
  sourceName?: string;
  people: StartingPerson[];
}

let pending: CommitmentStart | undefined;

/** Sets what the next form opens with. */
export function startCommitmentWith(start: CommitmentStart): void {
  pending = start;
}

/** What the form being opened starts with; nothing when it was opened on its own. */
export const startingCommitment = (): CommitmentStart | undefined => pending;

export function clearStartingCommitment(): void {
  pending = undefined;
}
