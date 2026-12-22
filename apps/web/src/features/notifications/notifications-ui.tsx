// The notification screens as one chunk (F-032 FR-014, FR-015, FR-017): the header control and the profile card. Both are loaded
// through this one file, as its default export, so the build makes one script and one style file for them and no shared piece
// besides: every extra file is another name in the app's first load (F-010's budget).
import NotificationShellParts from "./NotificationShellParts";
import ProfileNotificationSection from "./ProfileNotificationSection";
import type { BackendDoorOptions } from "../../shared/records/backend-door";

/** `control` is the header control (it finds its own sign-in; nothing is drawn until someone is signed in); `profile` is the profile card. */
export default function NotificationScreens({ part, signIn }: { part: "control" | "profile"; signIn?: BackendDoorOptions }) {
  if (part === "control") return <NotificationShellParts />;
  return signIn === undefined ? null : <ProfileNotificationSection signIn={signIn} />;
}
