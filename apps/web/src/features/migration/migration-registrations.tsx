// What the migration and session screens put in the shell (F-033 CR-F033-04 part A; UI-01, UI-03, UI-07, UI-08): the page of the
// Migration review item and the page of the Knowledge sessions item, each owning the addresses under it. The screens load only when
// someone opens one, so the first load of the app stays inside F-010's budget. Returns the call that takes both pages away.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { knowledgePageOf, migrationPageOf } from "./migration-paths";

const MigrationScreens = lazy(() => import("./MigrationScreens"));
const KnowledgeScreens = lazy(() => import("./KnowledgeScreens"));

function migrationPage(path: string): FeaturePageView {
  const address = migrationPageOf(path);
  if (address === undefined) return null;
  return { title: address.page === "list" ? "Migration review" : "Migration batch", content: <Suspense fallback={<LoadingState />}><MigrationScreens address={address} /></Suspense> };
}

function knowledgePage(path: string): FeaturePageView {
  const address = knowledgePageOf(path);
  if (address === undefined) return null;
  return { title: address.page === "list" ? "Knowledge sessions" : "Knowledge session", content: <Suspense fallback={<LoadingState />}><KnowledgeScreens address={address} /></Suspense> };
}

export function registerMigrationPages(): () => void {
  const removeMigration = registerFeaturePage("migration", { ownsSubPaths: true, render: migrationPage });
  const removeKnowledge = registerFeaturePage("knowledge-sessions", { ownsSubPaths: true, render: knowledgePage });
  return () => {
    removeMigration();
    removeKnowledge();
  };
}
