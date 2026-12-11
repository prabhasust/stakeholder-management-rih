// What the app gives the document screens at sign-in (F-024 NFR-INT-06): the same way to get a token as the risk and
// commitment clients use, so no document screen signs in for itself. The client is built from it in
// `document-session.tsx`, which loads with the screens: this file stays tiny because it is part of the first load.
import { createContext, type ReactNode } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";

export const DocumentSignInContext = createContext<BackendDoorOptions | undefined>(undefined);

export function DocumentSessionProvider({ signIn, children }: { signIn: BackendDoorOptions; children: ReactNode }) {
  return <DocumentSignInContext.Provider value={signIn}>{children}</DocumentSignInContext.Provider>;
}
