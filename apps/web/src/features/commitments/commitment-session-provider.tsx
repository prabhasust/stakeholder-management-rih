// What the app gives the commitment screens at sign-in (F-021 NFR-INT-06): the same way to get a token as the register's
// client uses, so no commitment screen signs in for itself. The client is built from it in `commitment-session.tsx`, which
// loads with the screens: this file stays tiny because it is part of the app's first load (F-010's budget).
import { createContext, type ReactNode } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";

export const CommitmentSignInContext = createContext<BackendDoorOptions | undefined>(undefined);

export function CommitmentSessionProvider({ signIn, children }: { signIn: BackendDoorOptions; children: ReactNode }) {
  return <CommitmentSignInContext.Provider value={signIn}>{children}</CommitmentSignInContext.Provider>;
}
