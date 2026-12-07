// What the risk register puts in the shell (F-023 CR-F023-04): the page of the Risks item, which owns the addresses
// under it (`/risks/new`, `/risks/<id>`, `/risks/<id>/edit`), Home's "Open risks" card, and "Risk" in the header's quick
// create, which F-013 lists only for a user who may create business records. Returns the call that takes them away.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import { registerHomeCard } from "../../shared/records/home-card-registry";
import { registerQuickCreate } from "../../shared/records/quick-create-registry";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { navigate } from "../../shared/shell/routing";
import { NEW_RISK_PATH, riskPageOf } from "./risk-paths";

// Loaded when someone opens one, so the first load of the app stays inside F-010's budget.
const RiskScreens = lazy(() => import("./RiskScreens"));

const TITLES = { register: "Risks", new: "New risk", risk: "Risk", edit: "Edit risk" } as const;

function riskPage(path: string): FeaturePageView {
  const address = riskPageOf(path);
  if (address === undefined) return null;
  return { title: TITLES[address.page], content: <Suspense fallback={<LoadingState />}><RiskScreens address={address} /></Suspense> };
}

// The shell registers once before its first route decision and again from an effect (Shell.tsx). The quick-create list
// keeps every entry, so the earlier one is taken away first and the menu never shows "Risk" twice.
let removeQuickCreate: (() => void) | undefined;

/** Home's "Open risks" card (FR-031). It reads as the signed-in user, so it needs what the app gave at sign-in. */
function registerOpenRisksCard(signIn: BackendDoorOptions): () => void {
  return registerHomeCard({ row: "open-risks", id: "risk-matrix", load: async () => (await import("./risk-home-card")).loadOpenRisksFor(signIn) });
}

export function registerRiskPages(signIn?: BackendDoorOptions): () => void {
  const removePage = registerFeaturePage("risks", { ownsSubPaths: true, render: riskPage });
  const removeCard = signIn && registerOpenRisksCard(signIn);
  removeQuickCreate?.();
  const removeCreate = registerQuickCreate({ label: "Risk", kindClass: "business", run: () => navigate(NEW_RISK_PATH) });
  removeQuickCreate = removeCreate;
  return () => {
    removePage();
    removeCard?.();
    removeCreate();
    if (removeQuickCreate === removeCreate) removeQuickCreate = undefined;
  };
}
