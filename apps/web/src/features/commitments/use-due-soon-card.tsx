// Puts the commitments' hero line and "Due soon" card on Home (F-021 FR-031, T077). Home's board calls this when it is drawn, not
// the shell at start, so the first load of the app carries none of it and stays inside F-010's budget (as `use-open-risks-card`).
import { useContext, useState } from "react";
import { registerHomeCard } from "../../shared/records/home-card-registry";
import { registerHomeHeroPart } from "../../shared/records/home-hero-registry";
import { createCommitmentClient } from "./commitment-client";
import { dueSoonItemsOf, heroWordsOf } from "./commitment-hero-part";
import { CommitmentSignInContext } from "./commitment-session-provider";

/**
 * Both read the one summary door as the signed-in user. The card and the hero line ask for it together, so the answer is read once
 * and held for the visit. It is registered while the caller first draws, before the cards inside it ask for what is registered.
 */
export function useDueSoonCard(): void {
  const signIn = useContext(CommitmentSignInContext);
  useState(() => {
    if (signIn === undefined) return;
    const client = createCommitmentClient(signIn);
    let summary: ReturnType<typeof client.getMyCommitmentsSummary> | undefined;
    const readOnce = () => (summary ??= client.getMyCommitmentsSummary());
    registerHomeHeroPart({ id: "commitments-due-this-week", load: async () => heroWordsOf(await readOnce()) });
    registerHomeCard({ row: "due-soon", id: "commitments-due-soon", load: async () => dueSoonItemsOf(await readOnce()) });
  });
}
