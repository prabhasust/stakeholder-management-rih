// What the digest feature puts in the shell (F-031 T082, CR-F031-08): the page at `/digest`. It is not a menu item (the notice and the profile
// card link to it), so, like a document's page, the shell asks here before it says "not found". The page asks the backend, which decides who
// may have a digest; a user without a business role is told so in plain words. The page loads when someone opens it, so the first load of
// the app stays inside F-010's budget.
import { lazy, Suspense, type ReactNode } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { DIGEST_WORDS } from "./digest-words";

const DigestPage = lazy(() => import("./DigestPage"));

export const DIGEST_PATH = "/digest";

/** The digest page, when the address is `/digest` and the user is signed in. */
export function digestPage(path: string, signedIn: boolean): { title: string; content: ReactNode } | undefined {
  if (!signedIn || path !== DIGEST_PATH) return undefined;
  return { title: DIGEST_WORDS.title, content: <Suspense fallback={<LoadingState />}><DigestPage /></Suspense> };
}
