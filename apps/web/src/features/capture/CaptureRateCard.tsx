// The "Your capture rate" card of the profile page (F-018 FR-027, DC-05; CAP-15): the user's own matched and confirmed
// meetings and the rate, for the period in the two date boxes. It starts with the hub's usual period.
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { Skeleton } from "../../shared/components/Skeleton";
import { RecordsProblem } from "../../shared/records/records-client";
import { Card } from "../../shared/theme-components/Card";
import { DateField } from "../../shared/theme-components/form-fields";
import { KpiStrip } from "../../shared/theme-components/KpiStrip";
import type { CaptureClient, CaptureRate } from "./capture-client";
import { RATE_WORDS } from "./capture-messages";

type Reply =
  | { status: "loading" }
  | { status: "failed" }
  /** The hub will not count this period, and `reason` says why. */
  | { status: "refused"; reason: string }
  | { status: "ready"; figures: CaptureRate };

/** The reasons the hub names for a period it will not count. */
const REFUSALS: Record<string, string> = { range_too_long: RATE_WORDS.tooLong, from: RATE_WORDS.backwards };

export function CaptureRateCard({ client }: { client: CaptureClient }) {
  const [period, setPeriod] = useState({ from: "", to: "" });
  const [reply, setReply] = useState<Reply>({ status: "loading" });
  // Only the answer to the last question is shown, however the answers arrive.
  const latest = useRef(0);

  const read = useCallback(async (from?: string, to?: string) => {
    const mine = ++latest.current;
    try {
      const figures = await client.getRate(from, to);
      if (mine !== latest.current) return;
      setPeriod({ from: figures.from, to: figures.to });
      setReply({ status: "ready", figures });
    } catch (error) {
      if (mine !== latest.current) return;
      if (!(error instanceof RecordsProblem)) throw error;
      const reason = REFUSALS[error.field ?? ""];
      setReply(reason === undefined ? { status: "failed" } : { status: "refused", reason });
    }
  }, [client]);

  useEffect(() => { void read(); }, [read]);

  function change(next: { from: string; to: string }) {
    setPeriod(next);
    // A box that is half filled in asks nothing yet.
    if (next.from !== "" && next.to !== "") void read(next.from, next.to);
  }

  return (
    <Card title={RATE_WORDS.cardTitle} icon="chart">
      <div className="card-stack">
      <p>{RATE_WORDS.explain}</p>
      <div className="capture-period">
        <DateField label={RATE_WORDS.from} value={period.from} onChange={(from) => change({ ...period, from })} />
        <DateField label={RATE_WORDS.to} value={period.to} onChange={(to) => change({ ...period, to })} />
      </div>
      {reply.status === "loading" && <Skeleton shape="card" rows={2} />}
      {reply.status === "failed" && (
        <ErrorState message={RATE_WORDS.loadFailed} onTryAgain={() => void read(period.from || undefined, period.to || undefined)} />
      )}
      {reply.status === "refused" && <p role="alert" className="form-error">{reply.reason}</p>}
      {reply.status === "ready" && <Figures figures={reply.figures} />}
      </div>
    </Card>
  );
}

function Figures({ figures }: { figures: CaptureRate }) {
  if (figures.rate === null) return <p className="form-hint">{RATE_WORDS.none}</p>;
  return (
    <KpiStrip figures={[
      { label: RATE_WORDS.matched, number: figures.matched, testId: "capture-rate-matched" },
      { label: RATE_WORDS.confirmed, number: figures.confirmed, testId: "capture-rate-confirmed" },
      { label: RATE_WORDS.rate, number: `${figures.rate}%`, testId: "capture-rate-rate" },
    ]} />
  );
}
