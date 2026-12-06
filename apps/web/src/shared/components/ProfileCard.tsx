// The profile card (F-050 FR-056, UI-24): the initials avatar, the name, the position title and the organisation, then round
// icon buttons for the quick actions, then key facts. There is no photograph: the hub holds none, and this component takes no
// picture. A round button shows only for an action that is registered (or given by the style guide); with none, none is drawn.
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";
import { registeredQuickActions, type QuickAction } from "./quick-actions";
import "./primitives.css";

interface ProfileCardProps {
  name: string;
  positionTitle: string;
  organisationName: string;
  /** Key facts under the actions, as label and value pairs. */
  facts?: ReadonlyArray<{ label: string; value: string }>;
  /** The actions to show. The style guide gives its own; a page leaves this out and gets the registered ones. */
  actions?: readonly QuickAction[];
}

export function ProfileCard({ name, positionTitle, organisationName, facts = [], actions = registeredQuickActions() }: ProfileCardProps) {
  return (
    <article className="profile-card" data-testid="profile-card">
      <Avatar name={name} besideName />
      <h3 className="profile-card-name">{name}</h3>
      <p className="profile-card-line">{positionTitle}</p>
      <p className="profile-card-line">{organisationName}</p>
      {actions.length > 0 && (
        <div className="profile-card-actions">
          {actions.map((action) => (
            // The icon is hidden from screen readers, so the label is the button's name.
            <button key={action.id} type="button" className="round-action" aria-label={action.label} title={action.label} onClick={action.run}>
              <Icon name={action.icon} />
            </button>
          ))}
        </div>
      )}
      {facts.length > 0 && (
        <dl className="profile-card-facts">
          {facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}
        </dl>
      )}
    </article>
  );
}
