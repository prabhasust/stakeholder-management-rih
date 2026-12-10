// What the app gives the relationship screens at sign-in (F-025 NFR-INT-06): the same way to get a token as the register's
// client uses, so no relationship screen signs in for itself. The client is built from it in `relationship-session.tsx`,
// which loads with the screens: this file stays tiny because it is part of the app's first load (F-010's budget).
import { createContext, type ReactNode } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";

export const RelationshipSignInContext = createContext<BackendDoorOptions | undefined>(undefined);

export function RelationshipSessionProvider({ signIn, children }: { signIn: BackendDoorOptions; children: ReactNode }) {
  return <RelationshipSignInContext.Provider value={signIn}>{children}</RelationshipSignInContext.Provider>;
}
