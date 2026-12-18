// What the app gives the Policy watch screens at sign-in (F-045 NFR-INT-06): the same way to get a token as every other feature's
// client, so no watch screen signs in for itself. The client is built from it in `policy-watch-session.tsx`, which loads with the
// screens, so this file stays tiny: it is part of the app's first load (F-010's budget).
import { createContext, type ReactNode } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";

export const PolicyWatchSignInContext = createContext<BackendDoorOptions | undefined>(undefined);

export function PolicyWatchSessionProvider({ signIn, children }: { signIn: BackendDoorOptions; children: ReactNode }) {
  return <PolicyWatchSignInContext.Provider value={signIn}>{children}</PolicyWatchSignInContext.Provider>;
}
