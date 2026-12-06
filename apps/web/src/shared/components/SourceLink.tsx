// The source link of FS §9.5 (F-013 FR-035, Story 7 scenario 4): an icon that opens the record or document a value
// came from. Its accessible name says what it opens. Opening it asks the backend, which still decides whether the user
// may see the source (TS-20); the link is shown only because the backend already returned the source to this user.
import { Icon } from "./Icon";
import { PlainLink } from "./PlainLink";

interface SourceLinkProps {
  /** The hub address of the source record or document page. */
  path: string;
  /** What the source is, for example "Meeting with the Synthetic Planning Office". Read out by a screen reader. */
  sourceName: string;
}

/** An icon link to the source of a value. */
export function SourceLink({ path, sourceName }: SourceLinkProps) {
  return (
    <PlainLink path={path} accessibleName={`Open source: ${sourceName}`}>
      <Icon name="source" />
    </PlainLink>
  );
}
