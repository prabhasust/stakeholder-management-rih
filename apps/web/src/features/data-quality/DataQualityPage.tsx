// The Data quality page (F-031 T068, T072; FR-010, FR-011, FR-013, FR-015; UI-05): the four measures, a choice between "My records"
// and "All I may open", and five lists as tabs with their counts. The role check is the shell's and each door decides again.
// - The first view is the one the backend names as the user's default (a data steward starts on mine, an S&E lead on all, A-07).
// - A count the backend could not work out (a setting is unreadable, A-10) is left out of its tab, and the page says so in words.
// - Nothing on this page is written or suggested by AI, so nothing is labelled as AI (FR-013).
import { useCallback, useEffect, useState } from "react";
import { Tabs } from "../../shared/components/Tabs";
import { DATA_QUALITY_WORDS } from "../../shared/data-quality/data-quality-words";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import { BandPanel } from "../../shared/theme-components/BandPanel";
import { FilterPills } from "../../shared/theme-components/FilterPills";
import { Page } from "../../shared/theme-components/Page";
import { LIST_IDS, type DataQualitySummary, type ListId, type ViewId } from "./data-quality-client";
import { useDataQualityClient } from "./data-quality-client-hooks";
import { DataQualityList } from "./DataQualityList";
import { MeasuresStrip } from "./MeasuresStrip";
import "./data-quality.css";

const TAB_WORDS: Record<ListId, string> = {
  "reviews-due": "Reviews due", stale: "Stale", unverified: "Unverified", "no-steward": "No steward", "leaver-handover": "Leaver handover",
};
const VIEWS: ReadonlyArray<{ value: ViewId; label: string }> = [{ value: "mine", label: "My records" }, { value: "all", label: "All I may open" }];
const NO_REGISTERED_FEATURES: ReadonlySet<string> = new Set();

export default function DataQualityPage() {
  const client = useDataQualityClient();
  const [summary, setSummary] = useState<DataQualitySummary | undefined>(undefined);
  // What the user chose. Until they choose, the door picks the view and the page shows what it picked; the choice alone starts a new read,
  // so the first reply does not cause a second read of the same summary.
  const [chosen, setChosen] = useState<ViewId | undefined>(undefined);
  const [list, setList] = useState<ListId>("reviews-due");
  const [failure, setFailure] = useState<readonly string[] | undefined>(undefined);
  const [status, setStatus] = useState("");

  const read = useCallback((which: ViewId | undefined) => {
    client.getSummary(which).then(
      (next) => { setSummary(next); setFailure(undefined); },
      (error: unknown) => setFailure(problemMessage(error instanceof RecordsProblem ? error.kind : "unavailable", "read").lines),
    );
  }, [client]);
  useEffect(() => read(chosen), [read, chosen]);
  const view = chosen ?? summary?.view;

  if (failure !== undefined) return <Page><div role="alert" data-testid="data-quality-page">{failure.map((line) => <p key={line}>{line}</p>)}</div></Page>;
  if (summary === undefined || view === undefined) return <Page><p data-testid="data-quality-page">Loading</p></Page>;

  const tabs = LIST_IDS.map((id) => {
    const count = summary.counts[id];
    return {
      id, label: count === null ? TAB_WORDS[id] : `${TAB_WORDS[id]} (${count})`,
      panel: <DataQualityList list={id} view={view} onChanged={(message) => { if (message !== undefined) setStatus(message); read(view); }} />,
    };
  });
  return (
    <Page description="Who looks after each record, what is due for review, and what has gone out of date.">
      <div data-testid="data-quality-page" className="page-stack">
        {summary.settingsState === "unavailable" && <p role="alert">{DATA_QUALITY_WORDS.settingsUnavailable}</p>}
        <MeasuresStrip measures={summary.measures} />
        <p role="status" data-testid="data-quality-status">{status}</p>
        <BandPanel area="Data quality" title="Records to look after" icon="data-quality"
          aside={<FilterPills label="Show" value={view} options={VIEWS} onChange={(value) => setChosen(value as ViewId)} />}>
          <Tabs label="Data quality lists" tabs={tabs} registered={NO_REGISTERED_FEATURES} selectedId={list} onSelect={(id) => setList(id as ListId)} testIdPrefix="dq-tab-" />
        </BandPanel>
      </div>
    </Page>
  );
}
