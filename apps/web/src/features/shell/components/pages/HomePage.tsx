// Home, the "My work" page (F-051 FR-039 to FR-042, FR-055 as amended by FR-064; design-system.md 10): the main action,
// the ways in and the help line here, and the data cards in HomeBoard. The page title is the greeting, which the shell
// draws. Nothing on this page is invented: a card whose feature is not built says what will appear.
import { lazy, Suspense, useEffect, useState } from "react";
import { PrimaryButton } from "../../../../shared/components/PrimaryButton";
import { Skeleton } from "../../../../shared/components/Skeleton";
import { useOptionalRecordsSession } from "../../../../shared/records/records-context";
import { navigate } from "../../../../shared/shell/routing";
import { Page } from "../../../../shared/theme-components/Page";
import { HomeTiles, shownTiles } from "./HomeTiles";
import "./home.css";

const HomeBoard = lazy(() => import("./HomeBoard"));

interface HomePageProps {
  /** The menu items the user's roles allow; they decide the tiles. */
  allowedKeys?: readonly string[];
  appName?: string;
}

/** Whether the user may create business records, the question the header's quick create asks. No answer means no. */
function useMayCreate(): boolean {
  const client = useOptionalRecordsSession()?.client;
  const [mayCreate, setMayCreate] = useState(false);
  useEffect(() => {
    if (client === undefined) return;
    let current = true;
    // The tile only guides the user; the create door decides again in any case.
    client.getMyAccess().then(
      (access) => { if (current) setMayCreate(access.actions.business?.includes("create") === true); },
      () => {},
    );
    return () => { current = false; };
  }, [client]);
  return mayCreate;
}

export function HomePage({ allowedKeys = [], appName = "" }: HomePageProps) {
  const mayCreate = useMayCreate();
  // A way in to creating is there only for a user who may create (FR-040: the action must exist for their role).
  const tiles = shownTiles(allowedKeys).filter((tile) => tile.key !== "log-an-interaction" || mayCreate);
  const logTile = tiles.find((tile) => tile.key === "log-an-interaction");
  const shortcuts = <HomeTiles tiles={tiles} />;
  return (
    <Page
      description={appName === "" ? "Your overview" : `${appName} · Your overview`}
      actions={logTile && <PrimaryButton label={logTile.words} onClick={() => navigate(logTile.path)} />}
    >
      <Suspense fallback={<>{shortcuts}<Skeleton shape="card" rows={3} /></>}>
        <HomeBoard>{shortcuts}</HomeBoard>
      </Suspense>
      <p className="home-help" data-testid="home-help">
        New here? Press Ctrl K to find a page or create a record. Ask your hub administrator if you can&apos;t see something you need.
      </p>
    </Page>
  );
}
