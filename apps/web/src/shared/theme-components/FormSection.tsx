// One group of related fields in a form (F-051; design-system.md 12.4): a hairline and a title, named for screen
// readers as a group.
import { useId, type ReactNode } from "react";
import "./form.css";

export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId();
  return (
    <div className="form-section" role="group" aria-labelledby={titleId}>
      <h3 id={titleId} className="form-section-title">{title}</h3>
      {children}
    </div>
  );
}
