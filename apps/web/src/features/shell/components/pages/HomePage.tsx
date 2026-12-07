// Home, the "My work" page (F-051 FR-039 to FR-042, FR-055 as amended by FR-064; design-system.md 10): the main action,
// the ways in and the help line here, and the data cards in HomeBoard. The page title is the greeting, which the shell
// draws. Nothing on this page is invented: a card whose feature is not built says what will appear.
import { lazy, Suspense } from "react";
import { PrimaryButton } from "../../../../shared/components/PrimaryButton";
import { Skeleton } from "../../../../shared/components/Skeleton";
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

export function HomePage({ allowedKeys = [], appName = "" }: HomePageProps) {
  const tiles = shownTiles(allowedKeys);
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
