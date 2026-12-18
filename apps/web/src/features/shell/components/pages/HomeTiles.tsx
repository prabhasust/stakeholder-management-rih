// The four ways in on Home (F-051 FR-040; data-model.md 2.3). A tile is shown only when the user's role allows its menu
// item and a feature has built the page; otherwise it is not there at all, never disabled.
import type { IconName } from "../../../../shared/components/icon-name";
import { InAppLink } from "../../../../shared/components/InAppLink";
import { featurePageOf } from "../../../../shared/shell/feature-pages";
import { IconTile } from "../../../../shared/theme-components/IconTile";

interface Tile { key: string; words: string; itemKey: string; path: string; icon: IconName }

export const HOME_TILES: readonly Tile[] = [
  // The log form, not the Interactions page: that page holds only restore links (F-016 UI-05).
  { key: "log-an-interaction", words: "Log an interaction", itemKey: "interactions", path: "/interactions/new", icon: "interactions" },
  { key: "prepare-a-briefing", words: "Prepare a briefing", itemKey: "briefings", path: "/briefings", icon: "briefings" },
  { key: "check-commitments", words: "Check commitments", itemKey: "my-commitments", path: "/my-commitments", icon: "commitments" },
  { key: "find-a-stakeholder", words: "Find a stakeholder", itemKey: "stakeholders", path: "/stakeholders", icon: "people" },
];

export function shownTiles(allowedKeys: readonly string[]): Tile[] {
  return HOME_TILES.filter((tile) => allowedKeys.includes(tile.itemKey) && featurePageOf(tile.itemKey) !== undefined);
}

export function HomeTiles({ tiles }: { tiles: readonly Tile[] }) {
  if (tiles.length === 0) return null;
  return (
    <ul className="home-tiles" data-testid="home-tiles">
      {tiles.map((tile) => (
        <li key={tile.key}>
          <InAppLink path={tile.path} className="home-tile">
            <span className="home-tile-inside" data-testid={`home-tile-${tile.key}`}>
              <IconTile icon={tile.icon} />
              {tile.words}
            </span>
          </InAppLink>
        </li>
      ))}
    </ul>
  );
}
