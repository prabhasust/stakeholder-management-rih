// "Your profile" (F-018 UI contract S20, capture part; FR-006): opened from the user menu. Today it holds the calendar
// matching card; the capture rate card joins it later (T069).
import { useMemo } from "react";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import { Page } from "../../shared/theme-components/Page";
import { CalendarMatchingCard } from "./CalendarMatchingCard";
import { createCaptureClient } from "./capture-client";
import "./capture.css";

export default function ProfilePage({ signIn }: { signIn: BackendDoorOptions }) {
  const client = useMemo(() => createCaptureClient(signIn), [signIn]);
  return (
    <Page description="Settings that apply only to you">
      <div className="capture-profile">
        <CalendarMatchingCard client={client} />
      </div>
    </Page>
  );
}
