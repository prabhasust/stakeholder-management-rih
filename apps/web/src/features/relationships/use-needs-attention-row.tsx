// F-025 T083 (FR-015, FR-016; F-051 FR-041): puts "Needs your attention" items on Home. Home's board calls this when it is
// drawn, as it does for the open-risks card, so the first load of the app carries none of the relationship screens.
import { useContext, useState } from "react";
import { registerNeedsAttentionCard } from "./needs-attention-row";
import { createRelationshipClient } from "./relationship-client";
import { RelationshipSignInContext } from "./relationship-session-provider";

/** The card reads as the signed-in user, so it needs what the app gave at sign-in. Registered while Home first draws. */
export function useNeedsAttentionRow(): void {
  const signIn = useContext(RelationshipSignInContext);
  useState(() => signIn && registerNeedsAttentionCard(createRelationshipClient(signIn)));
}
