// The Success measures section of the admin area (F-034 FR-023 to FR-027, FR-030; admin-area-ui.md section 5).
// - Six rows in the hub's fixed order. Each shows its target, value, period, "Measured in FS-…" and a status in words and an
//   icon (`StatusChip`), or the reason it is not measured yet.
// - AI trust shows its two parts on their own lines.
// - **Change target** opens the matching setting's editor in place (the Settings card, so there is one editor); **Enter result**
//   (six-week question, permission tests) opens a form. After either is saved the measures are read again, so a status is never
//   worked out in the browser.
import { useCallback, useEffect, useState } from "react";
import { StatusChip } from "../../../shared/components/StatusChip";
import { SECONDARY_BUTTON_CLASS, SecondaryButton } from "../../../shared/components/SecondaryButton";
import { problemMessage } from "../../../shared/records/problem-messages";
import { RecordsProblem, type ProblemKind } from "../../../shared/records/records-client";
import { Card } from "../../../shared/theme-components/Card";
import { MEASURE_WORDS, notMergedWords } from "../admin-messages";
import type { AdminManualResult, AdminMeasure, AdminMeasurePart, AdminSettingView, ManualMeasureId } from "../api/admin-client";
import { useAdminClient } from "../api/admin-session";
import "../admin.css";
import { SettingCard } from "../settings/SettingsSection";
import { ManualResultForm } from "./ManualResultForm";

type Read =
  | { state: "loading" }
  | { state: "failed"; kind: ProblemKind }
  | { state: "ready"; measures: AdminMeasure[] };

const NAMES: Record<string, string> = {
  "capture-rate": "Capture rate", "six-week-question": "Six-week question", "briefing-time": "Briefing time",
  commitments: "Commitments", "ai-trust": "AI trust", use: "Use",
};
/** The status words and the tone (colour and icon) each takes: never colour alone (FS 9.2). */
const STATUS = {
  met: { word: "Met", tone: "good" },
  "not-met": { word: "Not met", tone: "risk" },
  "not-measured-yet": { word: "Not measured yet", tone: "steady" },
} as const;
/** Which manual result each measure (or part) takes, so only those offer **Enter result**. */
const MANUAL_OF: Record<string, { measure: ManualMeasureId; title: string }> = {
  "six-week-question": { measure: "six-week-question", title: "Six-week question" },
  "permission-tests": { measure: "ai-trust-permission-tests", title: "Permission tests" },
};
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2026-11-27" as "27 November 2026". */
function dateWords(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** The target in words: a number with its unit, or the fixed text. */
function targetWords(target: AdminMeasure["target"]): string {
  if (target.kind === "fixed-text") return `Target: ${target.text ?? ""}`;
  return `Target: ${target.number}${target.kind === "percentage" ? "%" : " minutes"}`;
}

/** The value in words, for the measures that have a number. */
function valueWords(measure: AdminMeasure): string | undefined {
  const value = measure.value;
  if (value === undefined) return undefined;
  if (measure.id === "use") return `${value.activeUsers} of ${value.pilotUsers} pilot users active`;
  if (measure.id === "commitments") return `Value: ${value.percentage}% of ${value.counted} commitments`;
  return undefined;
}

const periodWords = (measure: Pick<AdminMeasure, "periodFrom" | "periodTo">): string | undefined => {
  if (measure.periodFrom === undefined) return undefined;
  return measure.periodTo === undefined || measure.periodTo === measure.periodFrom
    ? `Period: ${dateWords(measure.periodFrom)}`
    : `Period: ${dateWords(measure.periodFrom)} to ${dateWords(measure.periodTo)}`;
};

/** "Last checked 27 November 2026 by Synthetic Checker: Met". */
const lastCheckedWords = (result: AdminManualResult): string => `Last checked ${dateWords(result.checkedOn)} by ${result.checkedBy}: ${result.met ? "Met" : "Not met"}`;

/** Why a status is not Met or Not met, in words. */
function reasonWords(thing: Pick<AdminMeasure, "statusReason" | "measuredBy">): string | undefined {
  if (thing.statusReason === "not-merged") return notMergedWords(thing.measuredBy ?? []);
  if (thing.statusReason === "no-data") return MEASURE_WORDS.noData;
  if (thing.statusReason === "no-result") return MEASURE_WORDS.noResult;
  return undefined;
}

function StatusLine({ status }: { status: AdminMeasure["status"] }) {
  return <StatusChip tone={STATUS[status].tone} word={STATUS[status].word} />;
}

/** One part of AI trust, on its own line. */
function PartLine({ part, onEnter }: { part: AdminMeasurePart; onEnter: (id: string) => void }) {
  const label = part.id === "ai-lines" ? "AI lines that carry a source" : "Permission tests";
  const result = part.value?.manualResult;
  const manual = MANUAL_OF[part.id];
  return (
    <div className="admin-measure-part">
      <p>{label}</p>
      <StatusLine status={part.status} />
      {reasonWords(part) !== undefined && <p>{reasonWords(part)}</p>}
      {result !== undefined && <p>{lastCheckedWords(result)}</p>}
      {manual !== undefined && (
        <button type="button" className={SECONDARY_BUTTON_CLASS} data-testid={`admin-enter-result-${manual.measure}`} onClick={() => onEnter(part.id)}>Enter result</button>
      )}
    </div>
  );
}

interface RowProps { measure: AdminMeasure; onEnter: (id: string) => void; onChangeTarget: (measure: AdminMeasure) => void }

function MeasureRow({ measure, onEnter, onChangeTarget }: RowProps) {
  const manual = MANUAL_OF[measure.id];
  const result = measure.value?.manualResult;
  const value = valueWords(measure);
  const period = periodWords(measure);
  // A measure with parts tells its reasons on the parts, so each reason is said once.
  const reason = measure.parts === undefined ? reasonWords(measure) : undefined;
  return (
    <div data-testid={`admin-measure-${measure.id}`}>
      <Card title={NAMES[measure.id] ?? measure.id}>
        <div className="card-stack compact-buttons">
        <StatusLine status={measure.status} />
        <p>{targetWords(measure.target)}</p>
        {value !== undefined && <p className="admin-value">{value}</p>}
        {period !== undefined && <p>{period}</p>}
        <p>{`Measured in ${measure.whereMeasured}`}</p>
        {reason !== undefined && <p>{reason}</p>}
        {result !== undefined && <p>{lastCheckedWords(result)}</p>}
        {measure.parts?.map((part) => <PartLine key={part.id} part={part} onEnter={onEnter} />)}
        <div className="admin-buttons">
          <SecondaryButton label="Change target" onClick={() => onChangeTarget(measure)} />
          {manual !== undefined && measure.parts === undefined && (
            <button type="button" className={SECONDARY_BUTTON_CLASS} data-testid={`admin-enter-result-${manual.measure}`} onClick={() => onEnter(measure.id)}>Enter result</button>
          )}
        </div>
        </div>
      </Card>
    </div>
  );
}

export function SuccessMeasuresSection() {
  const client = useAdminClient();
  const [read, setRead] = useState<Read>({ state: "loading" });
  const [reads, setReads] = useState(0);
  const [entering, setEntering] = useState<string | undefined>(undefined);
  const [target, setTarget] = useState<AdminSettingView | undefined>(undefined);

  useEffect(() => {
    let current = true;
    setRead({ state: "loading" });
    client.readSuccessMeasures().then(
      (measures) => { if (current) setRead({ state: "ready", measures }); },
      (error: unknown) => { if (current) setRead({ state: "failed", kind: error instanceof RecordsProblem ? error.kind : "unavailable" }); },
    );
    return () => { current = false; };
  }, [client, reads]);

  const readAgain = useCallback(() => setReads((count) => count + 1), []);

  /** Opens the target's setting in its editor: the setting is read first, so the editor holds the version it saves on. */
  async function changeTarget(measure: AdminMeasure) {
    const entries = await client.readAdminSettings().catch(() => []);
    const setting = entries.find((entry) => entry.key === measure.target.settingKey);
    // A row with no definition has no editor: it is the Settings section that says it cannot be read.
    if (setting !== undefined && "name" in setting) setTarget(setting);
  }

  if (read.state === "failed") {
    return (
      <div data-testid="admin-measures-section" role="alert">
        <Card>
          {problemMessage(read.kind, "read").lines.map((line) => <p key={line}>{line}</p>)}
          <SecondaryButton label="Try again" onClick={readAgain} />
        </Card>
      </div>
    );
  }
  if (read.state === "loading") return <p data-testid="admin-measures-section">{MEASURE_WORDS.loading}</p>;
  const manual = entering === undefined ? undefined : MANUAL_OF[entering];
  return (
    <div data-testid="admin-measures-section" className="band-cards record-card-grid">
      {read.measures.map((measure) => (
        <div key={measure.id} className="page-stack">
          <MeasureRow measure={measure} onEnter={setEntering} onChangeTarget={(chosen) => { void changeTarget(chosen); }} />
          {target !== undefined && target.key === measure.target.settingKey && (
            <SettingCard setting={target} startEditing onReload={readAgain}
              onSaved={() => { setTarget(undefined); readAgain(); }} />
          )}
        </div>
      ))}
      {manual !== undefined && (
        <ManualResultForm measure={manual.measure} title={manual.title} onClose={() => setEntering(undefined)}
          onSaved={() => { setEntering(undefined); readAgain(); }} />
      )}
    </div>
  );
}

export default SuccessMeasuresSection;
