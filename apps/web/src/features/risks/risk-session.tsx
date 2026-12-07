// The risk client of the signed-in session (F-023 NFR-INT-06): made once by the app over the same sign-in client as the
// register's, so no risk screen builds its own.
import { createContext, useContext, type ReactNode } from "react";
import type { RiskClient } from "./risk-client";

const RiskClientContext = createContext<RiskClient | undefined>(undefined);

export function RiskSessionProvider({ client, children }: { client: RiskClient; children: ReactNode }) {
  return <RiskClientContext.Provider value={client}>{children}</RiskClientContext.Provider>;
}

/** A risk screen shown outside a signed-in session is a programming error. */
export function useRiskClient(): RiskClient {
  const client = useContext(RiskClientContext);
  if (client === undefined) throw new Error("A risk screen needs a signed-in session.");
  return client;
}
