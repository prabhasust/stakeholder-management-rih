// What the app gives the Migration review screens at sign-in (F-033 NFR-INT-06): the same way to get a token as every other
// feature's client, so no migration screen signs in for itself. The client is built from it in `migration-session.tsx`, which
// loads with the screens, so this file stays tiny: it is part of the app's first load (F-010's budget).
import { createContext, type ReactNode } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";

export const MigrationSignInContext = createContext<BackendDoorOptions | undefined>(undefined);

export function MigrationSessionProvider({ signIn, children }: { signIn: BackendDoorOptions; children: ReactNode }) {
  return <MigrationSignInContext.Provider value={signIn}>{children}</MigrationSignInContext.Provider>;
}
