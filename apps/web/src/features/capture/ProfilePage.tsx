// "Your profile" (F-018 UI contract S20, capture part; FR-006, FR-027): opened from the user menu. It holds the calendar
// matching card and the user's own capture rate. F-031 (FR-021) adds the weekly digest card, for a user who has a digest.
// F-032 (FR-015, FR-017) adds the notification choices, which every signed-in user has, so the page is also drawn for a user
// who does not use capture: that user sees the notification card alone. The page is one chunk, so the shell's first load
// holds no second profile page (F-010's budget).
import { lazy, Suspense, useMemo } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import { Page } from "../../shared/theme-components/Page";
import { createDigestClient } from "../digest/digest-client";
import { DigestChoiceCard } from "../digest/DigestChoiceCard";
import { CalendarMatchingCard } from "./CalendarMatchingCard";
import { createCaptureClient } from "./capture-client";
import { useCaptureSignIn } from "./capture-sign-in";
import { CaptureRateCard } from "./CaptureRateCard";
import "./capture.css";

// The same chunk as the header control's, so the two share one script and one style file (notifications-ui.ts).
const NotificationScreens = lazy(() => import("../notifications/notifications-ui"));

export default function ProfilePage({ signIn }: { signIn: BackendDoorOptions }) {
  const client = useMemo(() => createCaptureClient(signIn), [signIn]);
  const digestClient = useMemo(() => createDigestClient(signIn), [signIn]);
  // The capture cards call capture's doors, so a user who does not use capture gets none of them (F-018 FR-040).
  const usesCapture = useCaptureSignIn() !== undefined;
  return (
    <Page description="Settings that apply only to you">
      <div className="capture-profile band-cards">
        {usesCapture && <CalendarMatchingCard client={client} />}
        {usesCapture && <DigestChoiceCard client={digestClient} />}
        {usesCapture && <CaptureRateCard client={client} />}
        <Suspense fallback={null}><NotificationScreens part="profile" signIn={signIn} /></Suspense>
      </div>
    </Page>
  );
}
