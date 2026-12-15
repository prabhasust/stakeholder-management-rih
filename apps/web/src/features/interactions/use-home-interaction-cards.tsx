// Puts the "Recent interactions" and "Upcoming engagement" cards on Home (F-051 FR-041, design-system.md 10). Home board calls
// this when it is drawn, not the shell at start, so the first load of the app carries none of it and stays inside F-010
// budget (as the other cards).
import { useState } from "react";
import { registerHomeCard } from "../../shared/records/home-card-registry";
import { useOptionalRecordsSession } from "../../shared/records/records-context";
import { loadHomeInteractionRows, type HomeInteractionRows } from "./home-interaction-rows";

/**
 * Both cards ask for the one read together, so it is made once and held for the visit (as the commitments summary is).
 * They are registered while the caller first draws, before the cards inside it ask for what is registered.
 */
export function useHomeInteractionCards(): void {
  const session = useOptionalRecordsSession();
  useState(() => {
    if (session === undefined) return;
    let rows: Promise<HomeInteractionRows> | undefined;
    const readOnce = () => (rows ??= loadHomeInteractionRows(session.client));
    registerHomeCard({ row: "recent-interactions", id: "interactions-recent", load: async () => (await readOnce()).recent });
    registerHomeCard({ row: "upcoming-engagement", id: "interactions-upcoming", load: async () => (await readOnce()).upcoming });
  });
}
