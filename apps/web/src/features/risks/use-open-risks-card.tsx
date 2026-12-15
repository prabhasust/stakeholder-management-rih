// Puts the "Open risks" card on Home (F-023 FR-031, T101). Home's cards call this when they are drawn, not the shell at
// start, so the first load of the app carries none of it and stays inside F-010's budget.
import { useContext, useState } from "react";
import { registerHomeCard } from "../../shared/records/home-card-registry";
import { createRiskClient } from "./risk-client";
import { loadOpenRisks } from "./risk-home-card";
import { RiskSignInContext } from "./risk-session-provider";

/**
 * The card reads as the signed-in user, so it needs what the app gave at sign-in. It is registered while the caller
 * first draws, before the card inside the caller asks for what is registered.
 */
export function useOpenRisksCard(): void {
  const signIn = useContext(RiskSignInContext);
  useState(() => signIn && registerHomeCard({ row: "open-risks", id: "risk-matrix", load: () => loadOpenRisks(createRiskClient(signIn)) }));
}
