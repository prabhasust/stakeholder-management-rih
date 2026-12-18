// What the message library puts in the shell (F-022 CR-F022-06): the page of the Positions item, which owns the addresses under it
// (`/positions/<id>`). Returns the call that takes it away. There is no quick create for a position here: a new position starts from an
// issue's page ("New position") or the library's own form (T049).
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { libraryPageOf } from "./library-paths";

// Loaded when someone opens one, so the first load of the app stays inside F-010's budget.
const LibraryScreens = lazy(() => import("./LibraryScreens"));

const TITLES = { library: "Message library", position: "Position" } as const;

function libraryPage(path: string): FeaturePageView {
  const address = libraryPageOf(path);
  if (address === undefined) return null;
  return { title: TITLES[address.page], content: <Suspense fallback={<LoadingState />}><LibraryScreens address={address} /></Suspense> };
}

export function registerLibraryPages(): () => void {
  return registerFeaturePage("positions", { ownsSubPaths: true, render: libraryPage });
}
