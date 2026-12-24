// F-035 T049 (FR-014, FR-025; contracts/activity-screens-ui.md UI-02, UI-05, UI-07 M-03): the Following list. Each record the user
// follows and may open, by name, with "Stop following". A record leaves the list only after the backend says the follow is
// stopped; if it fails the row stays and M-06 is shown. An empty list says M-03. "Show more" reads the next page.
import { useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import type { IconName } from "../../shared/components/icon-name";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { SensitivityBadge, type SensitivityLevel } from "../../shared/components/SensitivityBadge";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";
import { BandPanel } from "../../shared/theme-components/BandPanel";
import { IconTile } from "../../shared/theme-components/IconTile";
import { Page } from "../../shared/theme-components/Page";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import type { FollowKind, FollowingPage as FollowingRead } from "./activity-client";
import { ACTIVITY_WORDS } from "./activity-messages";
import { useActivityClient } from "./activity-session";
import "./activity.css";

const PAGE_SIZE = 20;
type Row = FollowingRead["records"][number];

/** The path word of a record's kind, as the doors name it. */
const KIND_OF: Record<string, FollowKind> = { person: "people", organisation: "organisations", issue: "issues" };
/** The same icon the record's own page carries. */
const ICON_OF: Record<string, IconName> = { person: "people", organisation: "organisations", issue: "issues" };

function FollowingRow({ row, onStopped }: { row: Row; onStopped: () => void }) {
  const client = useActivityClient();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<ProblemKind | undefined>();
  async function stop() {
    setBusy(true);
    setProblem(undefined);
    try {
      await client.stopFollowing(KIND_OF[row.record.kind], row.record.id);
      onStopped();
    } catch (failure) {
      setProblem(failure instanceof RecordsProblem ? failure.kind : "unavailable");
      setBusy(false);
    }
  }
  return (
    <li data-testid="following-row">
      <IconTile icon={ICON_OF[row.record.kind] ?? "follow"} />
      <span className="line-list-words"><InAppLink path={row.record.path}>{row.record.name}</InAppLink></span>
      <span className="line-list-end">
        <SensitivityBadge level={row.sensitivity as SensitivityLevel} />
        <SecondaryButton label="Stop following" name={`Stop following ${row.record.name}`} disabled={busy} onClick={() => { void stop(); }} />
      </span>
      {problem !== undefined && <span role="alert">{problemMessage(problem, "save").lines.join(" ")}</span>}
    </li>
  );
}

function FollowingList() {
  const client = useActivityClient();
  const first = useRegisterRead("following", () => client.listFollowing({ pageSize: PAGE_SIZE }));
  const [more, setMore] = useState<FollowingRead[]>([]);
  const [stopped, setStopped] = useState<ReadonlySet<string>>(new Set());
  const [moreProblem, setMoreProblem] = useState<ProblemKind | undefined>();

  async function showMore(cursor: string) {
    setMoreProblem(undefined);
    try {
      const next = await client.listFollowing({ pageSize: PAGE_SIZE, cursor });
      setMore((pages) => [...pages, next]);
    } catch (failure) {
      setMoreProblem(failure instanceof RecordsProblem ? failure.kind : "unavailable");
    }
  }

  return (
    <ReadStateView state={first.state} tryAgain={first.tryAgain}>
      {(head) => {
        const pages = [head, ...more];
        const rows = pages.flatMap((page) => page.records).filter((row) => !stopped.has(row.record.id));
        const last = pages[pages.length - 1];
        return (
          <div className="card-stack">
            {!head.complete && <p data-testid="following-incomplete">{ACTIVITY_WORDS.M08}</p>}
            {rows.length === 0 ? <p data-testid="following-empty">{ACTIVITY_WORDS.M03}</p> : (
              <ul className="line-list" aria-label="Records you follow" data-testid="following-list">
                {rows.map((row) => <FollowingRow key={row.record.id} row={row} onStopped={() => setStopped((ids) => new Set(ids).add(row.record.id))} />)}
              </ul>
            )}
            {moreProblem !== undefined && <p role="alert">{problemMessage(moreProblem, "read").lines.join(" ")}</p>}
            {last.nextCursor !== null && <SecondaryButton label="Show more" onClick={() => { void showMore(last.nextCursor as string); }} />}
          </div>
        );
      }}
    </ReadStateView>
  );
}

export function FollowingPage() {
  return (
    <Page description="The people, organisations and issues you follow. Following gives no extra access." actions={<InAppLink path="/feed">Back to the activity feed</InAppLink>}>
      <BandPanel area="Activity feed" title="Following" icon="follow">
        <div className="band-panel-body"><FollowingList /></div>
      </BandPanel>
    </Page>
  );
}
