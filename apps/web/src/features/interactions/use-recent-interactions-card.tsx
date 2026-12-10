// Puts the "Recent interactions" card on Home (F-051 FR-041, design-system.md 10). Home board calls this when it is drawn,
// not the shell at start, so the first load of the app carries none of it and stays inside F-010 budget (as the other cards).
import { useState } from "react";
import { registerHomeCard } from "../../shared/records/home-card-registry";
import { useOptionalRecordsSession } from "../../shared/records/records-context";
import { loadRecentInteractionItems } from "./recent-interactions-row";

/** Registers the card while the caller first draws, before the card inside it asks for what is registered. */
export function useRecentInteractionsCard(): void {
  const session = useOptionalRecordsSession();
  useState(() => session && registerHomeCard({
    row: "recent-interactions",
    id: "interactions-recent",
    load: () => loadRecentInteractionItems(session.client),
  }));
}
