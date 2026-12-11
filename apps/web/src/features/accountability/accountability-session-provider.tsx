// What the app gives the accountability screens at sign-in (F-026 NFR-INT-06): the same way to get a token as the risk
// and commitment clients use, so no accountability screen signs in for itself. This file stays tiny because it is part
// of the app's first load (F-010's budget); the client is built in `AccountabilityScreens.tsx`, which loads on demand.
import { createContext, type ReactNode } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";

export const AccountabilitySignInContext = createContext<BackendDoorOptions | undefined>(undefined);

export function AccountabilitySessionProvider({ signIn, children }: { signIn: BackendDoorOptions; children: ReactNode }) {
  return <AccountabilitySignInContext.Provider value={signIn}>{children}</AccountabilitySignInContext.Provider>;
}
