// Working-friction and solved-problem case tags for FR-015 and FR-016.

export interface MessCase {
  caseId: string;
  tag: "mixed_messages" | "missed_promise" | "role_confusion" | "key_person_loss";
  description: string;
  solvedProblem: string;
}

/** Creates the small approved set of solved-problem examples. */
export function createMessCases(): MessCase[] {
  return [
    { caseId: "MESS-001", tag: "mixed_messages", description: "Two replies use different deadlines.", solvedProblem: "Extract the resolved commitment and owner." },
    { caseId: "MESS-002", tag: "missed_promise", description: "A promised response remains overdue.", solvedProblem: "Surface and flag the missed commitment." },
    { caseId: "MESS-003", tag: "role_confusion", description: "An acting title differs from the signature.", solvedProblem: "Hold the role on the interaction." },
    { caseId: "MESS-004", tag: "key_person_loss", description: "The lead person changes after leave.", solvedProblem: "Preserve history and identify the new responsible person." },
  ];
}
