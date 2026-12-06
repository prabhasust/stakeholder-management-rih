// The avatar of F-050 FR-011: the initials of a name on a neutral round background. The hub holds no photograph of a person,
// so this component takes no picture and renders no image element, whatever it is given. Beside a visible name it is hidden from
// screen readers (the name is already read); alone it is an image role named with the full name. A name that is too long
// to show on a card is shortened by the card; here the full name is on focus (title) and to a screen reader (aria-label).
import { initialsOf } from "./initials";
import "./primitives.css";

interface AvatarProps {
  /** The person's or organisation's full name. */
  name: string;
  /** True when the name is shown next to the avatar, so a screen reader need not read it twice. */
  besideName?: boolean;
}

/** The longest name shown without making the avatar focusable: longer ones need the full name on focus. */
const LONG_NAME = 30;

export function Avatar({ name, besideName = false }: AvatarProps) {
  const isLong = name.length > LONG_NAME;
  if (besideName) {
    return <span className="avatar" data-testid="avatar" aria-hidden="true">{initialsOf(name)}</span>;
  }
  return (
    <span className="avatar" data-testid="avatar" role="img" aria-label={name} title={isLong ? name : undefined} tabIndex={isLong ? 0 : undefined}>
      {initialsOf(name)}
    </span>
  );
}
