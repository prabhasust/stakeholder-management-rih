// What the notifications feature puts in the shell (F-032 FR-017): the header control, drawn on every page for a signed-in user, and the
// profile page for a user who does not use capture (capture draws the same page for those who do, and adds this section to it).
// Everything here loads when needed, so the first load of the app stays inside F-010's budget.
import { lazy, Suspense, type ReactNode } from "react";
import { PROFILE_PAGE } from "../../../../../packages/navigation-catalogue";
import { LoadingState } from "../../shared/components/LoadingState";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import { Page } from "../../shared/theme-components/Page";
import { useNotificationsSignIn } from "./notifications-session-provider";

const NotificationsControl = lazy(() => import("./NotificationsControl"));
export const ProfileNotificationSection = lazy(() => import("./ProfileNotificationSection"));

/** Drawn by the shell on every page: nothing until someone is signed in. */
export function NotificationShellParts() {
  const signIn = useNotificationsSignIn();
  if (signIn === undefined) return null;
  return <Suspense fallback={null}><NotificationsControl signIn={signIn} /></Suspense>;
}

/** The profile page for a user with no capture: just the notifications card. Undefined when the address is not the profile's. */
export function notificationsProfilePage(path: string, signIn: BackendDoorOptions | undefined): { title: string; content: ReactNode } | undefined {
  if (signIn === undefined || path !== PROFILE_PAGE.path) return undefined;
  return {
    title: PROFILE_PAGE.title,
    content: (
      <Suspense fallback={<LoadingState />}>
        <Page description="Settings that apply only to you"><ProfileNotificationSection signIn={signIn} /></Page>
      </Suspense>
    ),
  };
}
