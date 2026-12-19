// What the app gives the notification screens at sign-in (F-032 NFR-INT-06): the same way to get a token as the other features'
// clients use, so no notification screen signs in for itself. Part of the app's first load (F-010's budget), so it stays tiny; the
// client and the screens load when first needed.
import { createContext, useContext, type ReactNode } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";

const NotificationsSignInContext = createContext<BackendDoorOptions | undefined>(undefined);

export function NotificationsSessionProvider({ signIn, children }: { signIn: BackendDoorOptions | undefined; children: ReactNode }) {
  return <NotificationsSignInContext.Provider value={signIn}>{children}</NotificationsSignInContext.Provider>;
}

/** How to call the notification doors, or undefined when nobody is signed in. */
export function useNotificationsSignIn(): BackendDoorOptions | undefined {
  return useContext(NotificationsSignInContext);
}
