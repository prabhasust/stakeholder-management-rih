// What the app gives the activity screens at sign-in (F-035 NFR-INT-06): the same way to get a token as the other features' clients
// use, so no activity screen signs in for itself. The client is built from it in `activity-session.tsx`, which loads with the
// screens: this file stays tiny because it is part of the app's first load (F-010's budget).
import { createContext, type ReactNode } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";

export const ActivitySignInContext = createContext<BackendDoorOptions | undefined>(undefined);

export function ActivitySessionProvider({ signIn, children }: { signIn: BackendDoorOptions; children: ReactNode }) {
  return <ActivitySignInContext.Provider value={signIn}>{children}</ActivitySignInContext.Provider>;
}
