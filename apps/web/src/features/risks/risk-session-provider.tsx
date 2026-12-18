// What the app gives the risk screens at sign-in (F-023 NFR-INT-06): the same way to get a token as the register's
// client uses, so no risk screen signs in for itself. The risk client is built from it in `risk-session.tsx`, which
// loads with the screens: this file stays tiny because it is part of the app's first load (F-010's budget).
import { createContext, type ReactNode } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";

export const RiskSignInContext = createContext<BackendDoorOptions | undefined>(undefined);

export function RiskSessionProvider({ signIn, children }: { signIn: BackendDoorOptions; children: ReactNode }) {
  return <RiskSignInContext.Provider value={signIn}>{children}</RiskSignInContext.Provider>;
}
