// F-030 T033 (FR-031; contracts/briefing-page-ui.md section 3 "Preview"): the briefing laid out as the file would be, read only. It shows
// the status, the labels, the sources and the sensitivity, and has no controls except Close. No file is made, so nothing is downloaded.
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import type { BriefingPack } from "./api/briefing-client";
import { SECTION_TITLES } from "./briefing-messages";

const LEVEL_WORDS: Record<BriefingPack["sensitivity"], string> = { general: "General", sensitive: "Sensitive", restricted: "Ministerial – restricted" };

function labelOf(line: BriefingPack["sections"][number]["lines"][number]): string {
  if (line.kind === "from-records") return "From records";
  return line.state === "ai-confirmed" ? "AI, confirmed" : "AI draft";
}

export function PreviewDialog({ pack, onClose }: { pack: BriefingPack; onClose: () => void }) {
  const sources = [...new Map(pack.sections.flatMap((section) => section.lines.flatMap((line) => line.citations)).map((citation) => [citation.number, citation])).values()].sort((a, b) => a.number - b.number);
  return (
    <ModalCard labelledBy="briefing-preview-title" testId="briefing-preview" onClose={onClose}>
      <h2 id="briefing-preview-title">Preview</h2>
      <p className="briefing-preview-status">
        {pack.status === "reviewed" ? `Reviewed — ${pack.reviewedBy ?? ""}, ${pack.reviewedOn ?? ""}` : "AI draft"} · <SensitivityBadge level={pack.sensitivity} />
      </p>
      <p className="briefing-preview-marking">Sensitivity: {LEVEL_WORDS[pack.sensitivity]}</p>
      <h3>{pack.subject.title}</h3>
      {pack.sections.map((section) => (
        <section key={section.id}>
          <h4>{SECTION_TITLES[section.id]}</h4>
          {section.noneRecorded && <p>None recorded</p>}
          <ul>{section.lines.map((line) => <li key={line.lineId}><strong>{labelOf(line)}.</strong> {line.text} {line.citations.map((citation) => `[${citation.number}]`).join(" ")}</li>)}</ul>
        </section>
      ))}
      <h4>Sources</h4>
      <ol>{sources.map((source) => <li key={source.number}>[{source.number}] {source.title}</li>)}</ol>
      <SecondaryButton label="Close" onClick={onClose} />
    </ModalCard>
  );
}
