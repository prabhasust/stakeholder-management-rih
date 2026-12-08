// What capture puts in the shell (F-018 CR-F018-05). Everything here is loaded only when it is needed, so the first load
// of the app stays inside F-010's budget.
import { lazy, Suspense, type ReactNode } from "react";
import { PROFILE_PAGE } from "../../../../../packages/navigation-catalogue";
import { LoadingState } from "../../shared/components/LoadingState";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { capturePageOf } from "./capture-paths";
import { useCaptureSignIn } from "./capture-sign-in";

const CaptureSession = lazy(() => import("./CaptureSession"));
const ProfilePage = lazy(() => import("./ProfilePage"));
const CaptureInboxPage = lazy(() => import("./CaptureInboxPage"));

/** The page of the "Capture inbox" item, which also owns the address of one item under it. */
function inboxPage(path: string): FeaturePageView {
  const address = capturePageOf(path);
  if (address === undefined) return null;
  const content = <Suspense fallback={<LoadingState />}><CaptureInboxPage itemId={address.itemId} /></Suspense>;
  return { title: "Capture inbox", content };
}

export function registerCapturePages(): () => void {
  return registerFeaturePage("capture-inbox", { ownsSubPaths: true, render: inboxPage });
}

/**
 * The profile page, when the address is its own and the user uses capture. It is not a menu item, so the shell asks
 * here before it says "not found".
 */
export function captureProfilePage(path: string, signIn: BackendDoorOptions | undefined): { title: string; content: ReactNode } | undefined {
  if (signIn === undefined || path !== PROFILE_PAGE.path) return undefined;
  return { title: PROFILE_PAGE.title, content: <Suspense fallback={<LoadingState />}><ProfilePage signIn={signIn} /></Suspense> };
}

/** Drawn by the shell on every page: nothing for a user who does not use capture. */
export function CaptureShellParts() {
  const signIn = useCaptureSignIn();
  if (signIn === undefined) return null;
  return <Suspense fallback={null}><CaptureSession signIn={signIn} /></Suspense>;
}
