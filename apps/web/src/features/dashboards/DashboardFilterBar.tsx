// F-027 T042 (FR-004, FR-005): role, topic, organisation, owner and period. The choices come from the hub's reply, so
// none of them names a record the viewer may not see.
import { useEffect, useState, type ReactNode } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { DetailPanel } from "../../shared/theme-components/DetailPanel";
import { useNarrowScreen } from "../../shared/records/RecordPage";
import { DateField } from "../../shared/theme-components/form-fields";
import { FilterPills } from "../../shared/theme-components/FilterPills";
import { FilterSelect } from "../../shared/theme-components/FilterSelect";
import { Toolbar } from "../../shared/theme-components/Toolbar";
import { defaultOwnerOf, type FilterChoice, type Period } from "./filter-choice";
import type { FilterChoices, ViewId } from "./reports-client";

interface DashboardFilterBarProps {
  view: ViewId;
  choice: FilterChoice;
  /** From the last reply; undefined before the first one. */
  choices?: FilterChoices;
  /** The words of the default period, from the hub's reply: "Last 12 months". */
  defaultPeriod: string;
  onChange: (choice: FilterChoice) => void;
}

const LISTS = [
  { key: "role", label: "Role", from: "roles" },
  { key: "topic", label: "Topic", from: "topics" },
  { key: "organisation", label: "Organisation", from: "organisations" },
] as const;

const OWNERS =[{ value: "me", label: "Me" }, { value: "any", label: "Everyone" }];

const PERIODS = [
  { value: "this-quarter", label: "This quarter" },
  { value: "last-quarter", label: "Last quarter" },
  { value: "custom", label: "Custom" },
];

function FilterFields({ view, choice, choices, defaultPeriod, onChange }: DashboardFilterBarProps) {
  // The view's own start is sent as no choice, so "Clear filters" appears only for a real change.
  const chooseOwner = (value: string) => onChange({ ...choice, owner: value === defaultOwnerOf(view) ? undefined : (value as "me" | "any") });
  return (
    <Toolbar>
      {LISTS.map(({ key, label, from }) => (
        <FilterSelect key={key} label={label} value={choice[key]}
          options={(choices?.[from] ?? []).map(({ id, name }) => ({ value: id, label: name }))}
          onChange={(value) => onChange({ ...choice, [key]: value })} />
      ))}
      <FilterPills label="Owner" value={choice.owner ?? defaultOwnerOf(view)} options={OWNERS} onChange={chooseOwner} />
      <FilterSelect label="Period" anyLabel={defaultPeriod} value={choice.period} options={PERIODS}
        onChange={(value) => onChange({ ...choice, period: value as Period | undefined })} />
      {choice.period === "custom" && (
        <>
          <DateField label="From" value={choice.from ?? ""} onChange={(from) => onChange({ ...choice, from })} />
          <DateField label="To" value={choice.to ?? ""} onChange={(to) => onChange({ ...choice, to })} />
        </>
      )}
    </Toolbar>
  );
}

/** The phone's full-screen home for the filters (contracts/dashboards-ui.md section 6). */
function FiltersSheet({ opener, onClose, children }: { opener: HTMLElement; onClose: () => void; children: ReactNode }) {
  // Runs as the sheet leaves the page: only then can the button under it take the focus.
  useEffect(() => () => opener.focus(), [opener]);
  return (
    <DetailPanel label="Filters" overlay backWords="Back to the dashboard" onClose={onClose}>
      <h2 className="dashboard-panel-title">Filters</h2>
      <div className="dashboard-sheet">{children}</div>
    </DetailPanel>
  );
}

export function DashboardFilterBar(props: DashboardFilterBarProps) {
  const onPhone = useNarrowScreen();
  const [opener, setOpener] = useState<HTMLElement>();
  if (!onPhone) return <div className="dashboard-toolbar"><FilterFields {...props} /></div>;
  return (
    <div>
      <SecondaryButton label="Filters" onClick={() => setOpener(document.activeElement as HTMLElement)} />
      {opener && (
        <FiltersSheet opener={opener} onClose={() => setOpener(undefined)}>
          <FilterFields {...props} />
        </FiltersSheet>
      )}
    </div>
  );
}
