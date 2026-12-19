// What the app gives the notification screens at sign-in (F-032 NFR-INT-06): the same way to get a token as the other features'
// clients use, so no notification screen signs in for itself. Part of the app's first load (F-010's budget), so it stays tiny and
// adds no provider of its own: App.tsx already gives every signed-in screen the one sign-in (`riskSignIn`) through the activity
// feature's context, and notifications read that. The client and the screens load when first needed.
import { useContext } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import { ActivitySignInContext } from "../activity/activity-session-provider";

/** How to call the notification doors, or undefined when nobody is signed in. */
export function useNotificationsSignIn(): BackendDoorOptions | undefined {
  return useContext(ActivitySignInContext);
}
