// The small icons the shared components put beside a word (F-013 FR-035; FS §9.5, §9.2 "colour is never the only
// signal"; F-050 FR-047; F-051 FR-034). An icon is always paired with a word or a named button, so it is hidden from
// screen readers. The drawings are the hub's own (icon-paths.ts), so there is no image file and no icon package.
import type { IconName } from "./icon-name";
import { ICON_PATHS } from "./icon-paths";
import "./icon.css";

export type { IconName };

/**
 * One icon, hidden from screen readers. `data-icon` names it, so a test or a stylesheet can find it.
 * @param name which icon to show
 * @param colour a token colour such as "var(--color-status-risk)"; without it the icon takes the text colour
 */
export function Icon({ name, colour }: { name: IconName; colour?: string }) {
  return (
    <span aria-hidden="true" data-icon={name} className="icon" style={colour === undefined ? undefined : { color: colour }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" focusable="false">
        <path d={ICON_PATHS[name]} />
      </svg>
    </span>
  );
}
