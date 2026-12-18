// What the app gives the issue and library screens at sign-in (F-022 NFR-INT-06): the same way to get a token as the
// register's client uses. The clients are built in `issues-session.tsx`, which loads with the screens, so this file stays tiny
// (it is part of the app's first load, F-010's budget).
import { createContext, type ReactNode } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";

export const IssueSignInContext = createContext<BackendDoorOptions | undefined>(undefined);

export function IssueSessionProvider({ signIn, children }: { signIn: BackendDoorOptions; children: ReactNode }) {
  return <IssueSignInContext.Provider value={signIn}>{children}</IssueSignInContext.Provider>;
}
