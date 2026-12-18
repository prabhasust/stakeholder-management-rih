// A short note set apart from the content (F-051; design-system.md 12.5): amber for something to check before going
// on, info for something worth knowing. The icon differs with the tone, so colour is not the only signal.
import type { ReactNode } from "react";
import { Icon } from "../components/Icon";
import "./form.css";

export function Callout({ tone, children }: { tone: "amber" | "info"; children: ReactNode }) {
  return (
    <div role="note" className={`callout callout-${tone}`}>
      <Icon name={tone === "amber" ? "risk" : "question"} />
      <div>{children}</div>
    </div>
  );
}
