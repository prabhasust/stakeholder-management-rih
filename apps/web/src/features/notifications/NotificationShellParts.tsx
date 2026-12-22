// The header control for whoever is signed in: nothing until someone is (F-032 FR-017). It lives in the notification screens' chunk, so
// the shell's first load holds only the door that loads it (notifications-registrations.tsx).
import NotificationsControl from "./NotificationsControl";
import { useNotificationsSignIn } from "./notifications-session-provider";

export default function NotificationShellParts() {
  const signIn = useNotificationsSignIn();
  if (signIn === undefined) return null;
  return <NotificationsControl signIn={signIn} />;
}
