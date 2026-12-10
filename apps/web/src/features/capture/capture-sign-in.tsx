// What the app gives capture at sign-in (F-018 FR-040, NFR-INT-06). The value is present only for a user whose roles
// show the capture inbox. Everyone else gets nothing, so for them there is no tick, count, card, menu entry or
// request. The backend decides again on every door.
// This file is part of the app's first load (F-010's budget), so it stays tiny.
import { createContext, useContext, type ReactNode } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";

const CaptureSignInContext = createContext<BackendDoorOptions | undefined>(undefined);

export function CaptureSignInProvider({ signIn, children }: { signIn: BackendDoorOptions | undefined; children: ReactNode }) {
  return <CaptureSignInContext.Provider value={signIn}>{children}</CaptureSignInContext.Provider>;
}

/** How to call capture's doors, or undefined when the signed-in user does not use capture. */
export function useCaptureSignIn(): BackendDoorOptions | undefined {
  return useContext(CaptureSignInContext);
}
