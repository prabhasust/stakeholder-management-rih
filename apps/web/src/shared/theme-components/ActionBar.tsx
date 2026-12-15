// The actions that end a form (F-051; design-system.md 12.4): a hairline, then the secondary action and the one main
// action, in that order.
import type { ReactNode } from "react";
import "./form.css";

export function ActionBar({ secondary, primary }: { secondary: ReactNode; primary: ReactNode }) {
  return (
    <div className="action-bar">
      {secondary}
      {primary}
    </div>
  );
}
