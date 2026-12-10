// The accountability screens, loaded when someone opens the view (F-026 T036). The client is built here from the
// sign-in the app gave, so it loads with the screens and not in the app's first load.
import { useContext, useMemo } from "react";
import { createAccountabilityClient } from "./accountability-client";
import { AccountabilitySignInContext } from "./accountability-session-provider";
import { AccountabilityPage } from "./AccountabilityPage";

export default function AccountabilityScreens({ title }: { title: string }) {
  const signIn = useContext(AccountabilitySignInContext);
  // An accountability screen shown outside a signed-in session is a programming error.
  if (signIn === undefined) throw new Error("An accountability screen needs a signed-in session.");
  const client = useMemo(() => createAccountabilityClient(signIn), [signIn]);
  return <AccountabilityPage client={client} title={title} />;
}
