// The quick actions of the profile card (F-050 FR-056, UI-24): "Log an interaction", "Email" and "Follow". The card draws
// a round icon button only for an action a feature has registered here. No feature has registered one in this build, so the
// card shows none; the style guide supplies them by prop to show how they look. Nothing here sends or saves anything: an
// action's `run` opens a draft or a page for a person to review.
import type { IconName } from "./icon-name";

export interface QuickAction {
  id: string;
  /** The action's name in words. It is the button's accessible name, since the button shows only an icon. */
  label: string;
  icon: IconName;
  run: () => void;
}

let registered: QuickAction[] = [];

/** Registers an action. Returns the call that takes it away again. */
export function registerQuickAction(action: QuickAction): () => void {
  registered = [...registered.filter((existing) => existing.id !== action.id), action];
  return () => {
    registered = registered.filter((existing) => existing !== action);
  };
}

/** The registered actions, in the order they were registered. */
export function registeredQuickActions(): readonly QuickAction[] {
  return registered;
}

/** Takes every registered action away (used by tests). */
export function clearQuickActions(): void {
  registered = [];
}
