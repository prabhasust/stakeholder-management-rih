// "Your profile" (F-018 UI contract S20, capture part; FR-006, FR-027): opened from the user menu. It holds the calendar
// matching card and the user's own capture rate. F-031 (FR-021) adds the weekly digest card, for a user who has a digest.
import { Suspense, useMemo } from "react";
import { ProfileNotificationSection } from "../notifications/notifications-registrations";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import { Page } from "../../shared/theme-components/Page";
import { createDigestClient } from "../digest/digest-client";
import { DigestChoiceCard } from "../digest/DigestChoiceCard";
import { CalendarMatchingCard } from "./CalendarMatchingCard";
import { createCaptureClient } from "./capture-client";
import { CaptureRateCard } from "./CaptureRateCard";
import "./capture.css";

export default function ProfilePage({ signIn }: { signIn: BackendDoorOptions }) {
  const client = useMemo(() => createCaptureClient(signIn), [signIn]);
  const digestClient = useMemo(() => createDigestClient(signIn), [signIn]);
  return (
    <Page description="Settings that apply only to you">
      <div className="capture-profile">
        <CalendarMatchingCard client={client} />
        <DigestChoiceCard client={digestClient} />
        <CaptureRateCard client={client} />
        {/* F-032: the same notification choices every user has on this page. */}
        <Suspense fallback={null}><ProfileNotificationSection signIn={signIn} /></Suspense>
      </div>
    </Page>
  );
}
