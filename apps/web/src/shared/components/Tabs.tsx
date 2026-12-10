// The tabs of F-050 FR-014 and FR-059: Left and Right move between tabs (wrapping at the ends), Home and End go to the first
// and the last, and only the selected tab is in the tab order. A tab whose feature has not been merged is left out, not
// shown disabled: a disabled tab would point at something the user cannot reach. Panel content is whatever the caller gives.
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import "./primitives.css";

export interface TabSpec {
  id: string;
  label: string;
  panel: ReactNode;
  /** The feature that provides this tab, for example "F-035"; the tab is shown only when it is in `registered`. */
  requires?: string;
}

interface TabsProps {
  /** What the set of tabs is, for a screen reader, for example "Record". */
  label: string;
  tabs: readonly TabSpec[];
  /** The features that are merged. */
  registered: ReadonlySet<string>;
  /** The tab that is selected first (F-034: the admin area opens on the section the address names); the first tab when absent or not shown. */
  initialTabId?: string;
  /** When given, each tab button carries `data-testid="<prefix><tab id>"`. */
  testIdPrefix?: string;
}

export function Tabs({ label, tabs, registered, initialTabId, testIdPrefix }: TabsProps) {
  const base = useId();
  const shown = tabs.filter((tab) => tab.requires === undefined || registered.has(tab.requires));
  const [selectedId, setSelectedId] = useState(initialTabId ?? shown[0]?.id);
  const selected = shown.find((tab) => tab.id === selectedId) ?? shown[0];

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = shown.length - 1;
    const target = event.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : event.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
        : event.key === "Home" ? 0
          : event.key === "End" ? last : undefined;
    if (target === undefined) return;
    event.preventDefault();
    setSelectedId(shown[target].id);
    document.getElementById(`${base}-tab-${shown[target].id}`)?.focus();
  }

  if (shown.length === 0) return null;
  return (
    <div className="tabs">
      <div role="tablist" aria-label={label} className="tabs-list">
        {shown.map((tab, index) => (
          <button
            key={tab.id}
            id={`${base}-tab-${tab.id}`}
            type="button"
            role="tab"
            {...(testIdPrefix === undefined ? {} : { "data-testid": `${testIdPrefix}${tab.id}` })}
            className="tabs-tab"
            aria-selected={tab.id === selected.id}
            aria-controls={`${base}-panel`}
            tabIndex={tab.id === selected.id ? 0 : -1}
            onClick={() => setSelectedId(tab.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${selected.id}`} className="tabs-panel">
        {selected.panel}
      </div>
    </div>
  );
}
