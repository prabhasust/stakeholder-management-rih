// What the app gives the Briefings screens at sign-in (F-030 NFR-INT-06): the same way to get a token as the risk and commitment
// clients use, so no briefing screen signs in for itself. This file stays tiny because it is part of the app's first load (F-010's
// budget); the client is built in `BriefingScreens.tsx`, which loads on demand.
import { createContext, type ReactNode } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";

export const BriefingSignInContext = createContext<BackendDoorOptions | undefined>(undefined);

export function BriefingSessionProvider({ signIn, children }: { signIn: BackendDoorOptions; children: ReactNode }) {
  return <BriefingSignInContext.Provider value={signIn}>{children}</BriefingSignInContext.Provider>;
}
