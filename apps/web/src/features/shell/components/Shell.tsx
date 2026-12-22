// The frame every signed-in page sits in (F-010 FR-001, FR-003, FR-020): skip link, header, left navigation (or the bottom
// bar at phone width), page area with its title, and footer. The page shown comes from `decideRoute`, a pure decision in
// the browser (no backend call).
//
// Until the person has accepted the privacy notice on this browser, none of the hub is shown: only the status strip, the
// notice, and after Escape a panel that reopens it (FR-022, decision I4).
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { NAVIGATION_CATALOGUE } from "../../../../../../packages/navigation-catalogue";
import type { WebSettings } from "../../../shared/config/web-settings";
import { CaptureShellParts, captureProfilePage, registerCapturePages } from "../../capture/capture-registrations";
import { useNotificationsSignIn } from "../../notifications/notifications-session-provider";
import { registerDashboardsPage } from "../../dashboards/dashboards-registrations";
import { provingPage } from "../../framework-proving/ProvingPage";
import { provingRouteOf } from "../../framework-proving/proving-routes";
import { registerProvingExtras } from "../../framework-proving/proving-registrations";
import { registerInteractionPages } from "../../interactions/interaction-registrations";
import { registerRegisterPages } from "../../register/register-registrations";
import { registerRelationshipPages } from "../../relationships/relationship-registrations";
import { registerCommitmentPages } from "../../commitments/commitment-registrations";
import { registerMigrationPages } from "../../migration/migration-registrations";
// Loaded for what it registers: the `feed` page and the Follow, Mention and Activity-tab parts of the record pages (F-035).
import "../../activity/activity-registrations";
import { registerIssuePages } from "../../issues/issue-registrations";
import { registerLibraryPages } from "../../message-library/library-registrations";
import { registerRiskPages } from "../../risks/risk-registrations";
import { documentPage, registerDocumentPages } from "../../documents/document-registrations";
import { registerAccountabilityPages } from "../../accountability/accountability-registrations";
import { registerBriefingPages } from "../../briefings/briefing-registrations";
import { registerAdminPages } from "../../admin/admin-registrations";
import { registerDataQualityPages } from "../../data-quality/data-quality-registrations";
import { useOptionalDataQualitySignIn } from "../../data-quality/data-quality-session";
import { digestPage } from "../../digest/digest-registrations";
import { LazyStyleGuidePage } from "../../style-guide/lazy-style-guide-page";
import { styleGuideRouteOf } from "../../style-guide/style-guide-route";
import { featurePageOf, subPathOwners } from "../../../shared/shell/feature-pages";
import { decideRoute, type RouteDecision } from "../../../shared/shell/route-decision";
import { navigate } from "../../../shared/shell/routing";
import { readTeamsHost } from "../../../shared/shell/teams-host";
import { AskPaneProvider, useOptionalAskPane, type AskBff } from "../../ask/AskPaneProvider";
import { useCommandPaletteShortcut } from "../hooks/useCommandPaletteShortcut";
import { useCurrentPath } from "../hooks/useCurrentPath";
import { useNavigationCollapse } from "../hooks/useNavigationCollapse";
import { usePrivacyNotice } from "../hooks/usePrivacyNotice";
import type { ShellSession } from "../hooks/useShellSession";
import { BottomBar } from "./BottomBar";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { Navigation } from "./Navigation";
import { PageArea } from "./PageArea";
import { PageErrorBoundary } from "./PageErrorBoundary";
import { PrivacyNotice, PrivacyNoticePanel } from "./PrivacyNotice";
import { SidebarBrand } from "./SidebarBrand";
import { UserMenu } from "./UserMenu";
import { greetingOf } from "./pages/greeting";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { NotReadyYetPage } from "./pages/NotReadyYetPage";
import { RefusedPage } from "./pages/RefusedPage";

interface ShellProps {
  settings: WebSettings;
  session: ShellSession;
  onSignOut: () => void;
  /** The status strip, shown in the header. */
  status?: ReactNode;
  /** F-028: the backend client the Ask pane asks through. Without one there is no pane and the Ask place stays reserved, as before. */
  askBff?: AskBff;
}

const NOT_FOUND_PAGE = { title: "Page not found", content: <NotFoundPage /> };

// The page loads as its own chunk the first time it is drawn; the fallback is the shell's own loading words.
const STYLE_GUIDE_PAGE = {
  title: "Design system",
  content: (
    <Suspense fallback={<p>Loading…</p>}>
      <LazyStyleGuidePage />
    </Suspense>
  ),
};

interface HomeFacts { displayName: string; allowedKeys: readonly string[]; appName: string }

/** `name` is what the breadcrumb and the browser tab say, when the title on the page says something else. */
interface ShellPage { title: string; name?: string; content: ReactNode }

/**
 * The title and the content of the page a decision names, at this address. F-014 (CR-F014-03): a built item shows the
 * page a feature registered for it; with none registered it still shows "not ready yet". A registered page that has no
 * page at this address (it returns `null`) gives the shell's own not-found page.
 */
export function pageFor(decision: RouteDecision, path: string, home: HomeFacts = { displayName: "", allowedKeys: [], appName: "" }): ShellPage {
  switch (decision.kind) {
    // F-051 FR-039: Home's title is the greeting; the breadcrumb and the browser tab still say Home.
    case "home":
      return {
        title: greetingOf(new Date(), home.displayName), name: "Home",
        content: <HomePage allowedKeys={home.allowedKeys} appName={home.appName} />,
      };
    case "item_page": {
      const registration = featurePageOf(decision.item.itemKey);
      if (!registration) return { title: decision.item.title, content: <NotReadyYetPage /> };
      return registration.render(path) ?? NOT_FOUND_PAGE;
    }
    case "not_ready_yet":
      return { title: decision.item.title, content: <NotReadyYetPage /> };
    case "refused":
      return { title: decision.item.title, content: <RefusedPage rolesNeeded={decision.rolesNeeded} /> };
    case "not_found":
      return NOT_FOUND_PAGE;
  }
}

const AskPane = lazy(() => import("../../ask/components/AskPane"));
// F-032: the header control and the profile card are one chunk (notifications-ui.tsx), so the first load holds one name for them.
const NotificationScreens = lazy(() => import("../../notifications/notifications-ui"));
// Only a phone opens it, so it is fetched on the first press of More and does not add to the first load (F-010's
// budget). Whether it is open is held here, so a press before it has arrived is not lost.
const MorePanel = lazy(async () => ({ default: (await import("./MorePanel")).MorePanel }));

/**
 * The command palette, fetched just after the shell is shown: it stays out of the first load (F-010's budget) and is
 * already there at the first Ctrl+K, so its list is complete as soon as it opens (F-013 FR-044). Not `lazy`, which
 * would fetch it only at that first press and show nothing until it arrived.
 */
function useCommandPalette() {
  return useFetchedModule(() => import("./CommandPalette"))?.CommandPalette;
}

/** Fetches a module just after the shell is shown and draws again when it has arrived; undefined until then. */
function useFetchedModule<Module>(load: () => Promise<Module>): Module | undefined {
  const [module, setModule] = useState<Module>();
  useEffect(() => {
    void load().then(setModule);
    // `load` is a fixed import() call, so the fetch is made once.
  }, []);
  return module;
}

/**
 * Every feature's registration, in the order the shell has always made them. One list and one pair of hooks, so a feature adds a line
 * here and not two hook calls to the app's first load (F-010's budget; F-045 pr feedback 3). Each call returns the call that removes it.
 */
const FEATURE_REGISTRATIONS: ReadonlyArray<() => () => void> = [
  registerRegisterPages, // F-014 (CR-F014-03): the register's pages
  registerInteractionPages, // F-016 (CR-F016-04): the Interactions page and its quick create entry
  registerRiskPages, // F-023 (CR-F023-04): the risk pages
  registerIssuePages, // F-022 (CR-F022-06): the issue pages and "Issue" in the quick create
  registerLibraryPages, // F-022 (CR-F022-06): the message library's pages
  registerRelationshipPages, // F-025 (CR-F025-03, CR-F025-05): the Priority map pages and the relationship parts of a person's and an organisation's page
  registerCapturePages, // F-018 (CR-F018-05): the capture inbox's page
  registerCommitmentPages, // F-021 (CR-F021-04): the commitment pages, "Add commitment" and "New commitment"
  registerDocumentPages, // F-024 (CR-F024-04): the Documents tab of five record pages
  registerAccountabilityPages, // F-026 (FR-011): the accountability page
  registerBriefingPages, // F-030 (CR-F030-05): the Briefings page and the pack pages under it
  registerDashboardsPage, // F-027 (CR-F027-04): the Dashboards page
  registerMigrationPages, // F-033 (CR-F033-04 part A): the Migration review and Knowledge sessions pages
  registerAdminPages, // F-034 (CR-07): the admin area and the access-report page
  registerDataQualityPages, // F-031 (CR-F031-08): the Data quality page
];

function registerFeatureScreens(): () => void {
  const removers = FEATURE_REGISTRATIONS.map((register) => register());
  return () => removers.forEach((remove) => remove());
}

export function Shell({ settings, session, onSignOut, status, askBff }: ShellProps) {
  // The features' pages, registered before the first route decision so a record address is never decided before its owner is
  // known; the effect registers again after a remount and removes them on unmount (F-014 CR-F014-03).
  useState(registerFeatureScreens);
  useEffect(() => registerFeatureScreens(), []);
  // F-045: the Policy watch page registers itself when this file arrives, just after the shell is shown, as the command palette is fetched,
  // so it adds nothing to the first load (F-010's budget; pr feedback 3). The state change draws the page again once it is registered,
  // so a direct address still opens it.
  useFetchedModule(() => import("../../policy-watch/register-policy-watch"));
  const notice = usePrivacyNotice();
  // Read once, when the shell opens: a later page move drops the query but keeps the values (teams-host.ts).
  const [teams] = useState(() => readTeamsHost(window.location.search));

  // A Teams tab may name a page to open with (`page=`); it is a catalogue item key, turned into that item's own path.
  useEffect(() => {
    const item = NAVIGATION_CATALOGUE.find((entry) => entry.itemKey === teams.page);
    if (item) navigate(item.path);
  }, [teams.page]);

  const frame = (
    <ShellFrame settings={settings} session={session} onSignOut={onSignOut} status={status} host={teams.host}
      onOpenPrivacyNotice={notice.show} />
  );
  return (
    <>
      {notice.accepted ? (
        // F-028: the pane's state sits above the page area, so moving to another page keeps the pane and its exchanges.
        askBff ? <AskPaneProvider bff={askBff}>{frame}</AskPaneProvider> : frame
      ) : (
        // Nothing of the hub until the notice is accepted: the strip, and the panel once the notice is closed.
        <div className="shell shell-notice">
          {status}
          {!notice.open && <PrivacyNoticePanel onReopen={notice.show} />}
        </div>
      )}
      <PrivacyNotice open={notice.open} content={settings.shell.privacyNotice} onAccept={notice.accept} onDismiss={notice.dismiss} />
    </>
  );
}

interface ShellFrameProps extends ShellProps {
  host: "browser" | "teams";
  onOpenPrivacyNotice: () => void;
}

function ShellFrame({ settings, session, onSignOut, status, host, onOpenPrivacyNotice }: ShellFrameProps) {
  const path = useCurrentPath();
  const decision = decideRoute(path, session.view.roles, NAVIGATION_CATALOGUE, settings.shell.navigation, subPathOwners());
  // F-013 DEC-F013-02: the proving pages, in simulated mode only; anywhere else their addresses stay not found.
  const proving = decision.kind === "not_found" ? provingRouteOf(path, settings.environmentMode) : undefined;
  // F-050 FR-045: the style guide, in simulated and sandbox mode only; elsewhere its address stays not found.
  const styleGuide = decision.kind === "not_found" ? styleGuideRouteOf(path, settings.environmentMode) : undefined;
  const home = { displayName: session.view.displayName, allowedKeys: session.allowedItemKeys, appName: settings.shell.appName.value };
  // F-018 (CR-F018-05): "Your profile" is not a menu item, so its address is answered here.
  // F-032: every signed-in user has the notification choices on "Your profile", not capture users alone, so it is answered for
  // all of them; the page itself leaves out capture's cards for a user who does not use capture (ProfilePage.tsx).
  const profile = captureProfilePage(path, useNotificationsSignIn());
  // F-024 (FR-017): a document's page is not a menu item either; its address is answered here.
  const documentView = decision.kind === "not_found" ? documentPage(path) : undefined;
  // F-031 (CR-F031-08): the weekly digest page is not a menu item either; the notice and the profile card link to it.
  const signedInForDigest = useOptionalDataQualitySignIn() !== undefined;
  const digestView = decision.kind === "not_found" ? digestPage(path, signedInForDigest) : undefined;
  const page: ShellPage = styleGuide ? STYLE_GUIDE_PAGE : proving ? provingPage(proving) : profile ?? documentView ?? digestView ?? pageFor(decision, path, home);
  const pageName = page.name ?? page.title;
  const { collapsed, toggle } = useNavigationCollapse();
  const [moreOpen, setMoreOpen] = useState(false);
  // Stays true after the first press, so the panel stays in the page for the dialog to close and open.
  const [moreWanted, setMoreWanted] = useState(false);
  const openMore = () => {
    setMoreWanted(true);
    setMoreOpen(true);
  };
  // The palette keeps its own state once it is there; until then the first request is remembered here, so a press before
  // its code has arrived is not lost.
  const CommandPalette = useCommandPalette();
  const [paletteWanted, setPaletteWanted] = useState(false);
  useCommandPaletteShortcut(useCallback(() => setPaletteWanted(true), []));
  // F-028: signing out first aborts any question in flight and empties the pane, so nothing arrives later (T-MEM-02).
  const ask = useOptionalAskPane();
  const signOut = () => {
    ask?.resetAskPane();
    onSignOut();
  };
  const moreButton = useRef<HTMLButtonElement>(null);

  // F-013 DEC-F013-02: the proving pages' quick-create entry and record-page slots, only while a proving page is shown
  // (so simulated mode only). On every other page nothing is registered, so the shell asks the backend for nothing more
  // than F-010's `GET /api/me` (F-010 shell-requests test).
  const onProvingPage = proving !== undefined;
  useEffect(() => (onProvingPage ? registerProvingExtras() : undefined), [onProvingPage]);

  // The browser tab names the page and the app (FR-020).
  useEffect(() => {
    document.title = `${pageName} – ${settings.shell.appName.value}`;
  }, [pageName, settings.shell.appName.value]);

  return (
    // `hub-content` is F-004's name for "the hub is showing": the route-guard tests look for it before and after sign-in.
    <div className={host === "teams" ? "shell shell-in-teams" : "shell"} data-testid="hub-content">
      <a className="skip-link" href="#main-content" data-testid="skip-link">Skip to main content</a>
      {/* The stylesheet places the sidebar on the left; it follows the header here so the Tab order stays F-010's. */}
      <Header shell={settings.shell} view={session.view} onSignOut={signOut} status={status} host={host} pageTitle={pageName} />
      <div className={collapsed ? "shell-sidebar sidebar-collapsed" : "shell-sidebar"}>
        {/* Teams shows its own brand, so the tab has none (F-010 FR-028). */}
        {host !== "teams" && <SidebarBrand shell={settings.shell} />}
        <Navigation allowedKeys={session.allowedItemKeys} currentPath={path} collapsed={collapsed} onToggleCollapse={toggle} />
        <UserMenu view={session.view} onSignOut={signOut} variant="sidebar" />
      </div>
      <PageArea title={page.title}>
        {/* A new path starts the boundary afresh, so a fault on one page does not stay on the next (FR-014). */}
        <PageErrorBoundary key={path}>{page.content}</PageErrorBoundary>
      </PageArea>
      {/* The pane's code is fetched when it is first opened, so it does not add to the first load (F-010's budget). */}
      {ask?.isOpen && <Suspense fallback={null}><AskPane /></Suspense>}
      <BottomBar onOpenMore={openMore} moreRef={moreButton} />
      {moreWanted && (
        <Suspense fallback={null}>
          <MorePanel
            open={moreOpen}
            allowedKeys={session.allowedItemKeys}
            currentPath={path}
            onClose={() => setMoreOpen(false)}
            returnFocusTo={moreButton}
          />
        </Suspense>
      )}
      <Footer shell={settings.shell} buildVersion={settings.buildVersion} onOpenPrivacyNotice={onOpenPrivacyNotice} />
      {paletteWanted && CommandPalette && <CommandPalette allowedKeys={session.allowedItemKeys} openAtStart />}
      {/* F-018: the session tick and the inbox count, for capture users only. */}
      <CaptureShellParts />
      {/* F-032: the notifications control in the header, for every signed-in user. It loads when the shell does, in its own chunk. */}
      <Suspense fallback={null}><NotificationScreens part="control" /></Suspense>
    </div>
  );
}
