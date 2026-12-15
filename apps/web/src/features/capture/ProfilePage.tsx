// "Your profile" (F-018 UI contract S20, capture part; FR-006, FR-027): opened from the user menu. It holds the calendar
// matching card and the user's own capture rate.
import { useMemo } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import { Page } from "../../shared/theme-components/Page";
import { CalendarMatchingCard } from "./CalendarMatchingCard";
import { createCaptureClient } from "./capture-client";
import { CaptureRateCard } from "./CaptureRateCard";
import "./capture.css";

export default function ProfilePage({ signIn }: { signIn: BackendDoorOptions }) {
  const client = useMemo(() => createCaptureClient(signIn), [signIn]);
  return (
    <Page description="Settings that apply only to you">
      <div className="capture-profile">
        <CalendarMatchingCard client={client} />
        <CaptureRateCard client={client} />
      </div>
    </Page>
  );
}
