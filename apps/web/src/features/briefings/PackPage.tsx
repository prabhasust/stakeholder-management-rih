// F-030 T033 (FR-001, FR-004, FR-005, FR-009, FR-011, FR-013, FR-018, FR-019, FR-031 to FR-033; contracts/briefing-page-ui.md section 3):
// the pack page. First the filter form; then the briefing as a document with the section list and the side panel. At 1200 pixels and
// wider the three sit side by side; below that the document comes first and the section list and the side panel open from buttons.
// The page offers only the actions the reply's flags give (`canExport`, `offersAiActions`, `canMarkReviewed`) and decides none itself.
import { useMemo, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { problemMessage } from "../../shared/records/problem-messages";
import type { RecordsProblem } from "../../shared/records/records-client";
import { formatDateTime } from "../../shared/format/date-time";
import { Callout } from "../../shared/theme-components/Callout";
import { DocSectionNav } from "../../shared/theme-components/DocSectionNav";
import { HeaderCard } from "../../shared/theme-components/HeaderCard";
import { Page } from "../../shared/theme-components/Page";
import { useMediaQuery } from "../../shared/theme-components/useMediaQuery";
import type { BriefingClient, BriefingCitation, SubjectKind } from "./api/briefing-client";
import { BRIEFING_MESSAGES, SECTION_TITLES, type BriefingMessageId } from "./briefing-messages";
import { FilterForm, type RoleChoice } from "./FilterForm";
import { useBriefingPack } from "./hooks/useBriefingPack";
import { PackDocument, sectionHeadingId, type DocumentActions } from "./PackDocument";
import { PreviewDialog } from "./PreviewDialog";
import { SidePanel } from "./SidePanel";
import "./briefings.css";

/** From this width the section list, the document and the side panel sit side by side (FS 9.7, A-08). */
const THREE_COLUMNS_FROM = 1200;
const THREE_COLUMNS_QUERY = `(min-width: ${THREE_COLUMNS_FROM}px)`;

/** The fixed words for a failed request: this feature's own message where it has one, else F-013's. */
export function wordsOfProblem(problem: RecordsProblem): string {
  const named: Record<string, BriefingMessageId> = {
    "urn:srih:problem:seal_not_valid": "MSG-ENDED",
    "urn:srih:problem:export_not_allowed": "MSG-EXPORT-REFUSED",
    "urn:srih:problem:not_ready": "MSG-NO-SOURCE",
    "urn:srih:problem:not_reviewed": "MSG-CONFIRM-FIRST",
    "urn:srih:problem:not_allowed": "MSG-NO-ACCESS",
    "urn:srih:problem:unavailable": "MSG-HUB-UNAVAILABLE",
  };
  const id = problem.typeName === undefined ? undefined : named[problem.typeName];
  return id === undefined ? problemMessage(problem.kind, "read").lines.join(" ") : BRIEFING_MESSAGES[id];
}

interface PackPageProps {
  client: BriefingClient;
  subject: { kind: SubjectKind; id: string };
  /** The stakeholder-side roles the filter offers. */
  roles: readonly RoleChoice[];
}

export function PackPage({ client, subject, roles }: PackPageProps) {
  const pack = useBriefingPack(client);
  const wide = useMediaQuery(THREE_COLUMNS_QUERY);
  const [selected, setSelected] = useState<BriefingCitation | undefined>(undefined);
  const [previewing, setPreviewing] = useState(false);
  const [exportMenu, setExportMenu] = useState(false);
  const [panel, setPanel] = useState<"sections" | "evidence" | undefined>(undefined);
  const { state } = pack;

  const actions = useMemo<DocumentActions>(() => ({
    onSelect: setSelected,
    selectedNumber: selected?.number,
    busy: pack.busy,
    onConfirm: (lineId) => { void pack.act(lineId, "confirm"); },
    onRemove: (lineId) => { void pack.act(lineId, "remove"); },
    onSaveEdit: (lineId, text) => { void pack.act(lineId, "edit", text); },
  }), [pack, selected]);

  if (state.phase === "idle" || state.phase === "failed") {
    return (
      <div data-testid="briefing-pack" className="band-cards">
        <Page description="Choose how far back to look and which roles to include, then generate the briefing.">
          {state.phase === "failed" && <ErrorState message={wordsOfProblem(state.problem)} />}
          <div className="briefing-filters">
            <FilterForm roles={roles} onGenerate={(filters) => { setSelected(undefined); void pack.generate({ ...subject, ...filters }); }} />
          </div>
        </Page>
      </div>
    );
  }
  if (state.phase === "loading") return <div data-testid="briefing-pack"><LoadingState /></div>;

  const { pack: view, generatedAt } = state;
  const sections = view.sections.map((section) => ({ id: sectionHeadingId(section.id), title: SECTION_TITLES[section.id], count: section.lines.length }));
  const nav = <div className="theme-card"><DocSectionNav label="In this brief" sections={sections} /></div>;
  const side = <SidePanel pack={view} selected={selected} />;

  const actionButtons = (
    <>
      <SecondaryButton label="Preview" onClick={() => setPreviewing(true)} />
      {view.offersAiActions && <SecondaryButton label="Mark reviewed" disabled={!view.canMarkReviewed || pack.busy} onClick={() => { void pack.markReviewed(); }} />}
      <SecondaryButton label="Brief again" onClick={() => { setSelected(undefined); pack.reset(); }} />
      {!wide && <SecondaryButton label="Sections" onClick={() => setPanel((now) => (now === "sections" ? undefined : "sections"))} pressed={panel === "sections"} />}
      {!wide && <SecondaryButton label="Evidence" onClick={() => setPanel((now) => (now === "evidence" ? undefined : "evidence"))} pressed={panel === "evidence"} />}
      {view.canExport && (
        <span className="briefing-export">
          <PrimaryButton label="Export" disabled={pack.busy} onClick={() => setExportMenu((open) => !open)} />
          {exportMenu && (
            <span role="group" aria-label="Export as" className="briefing-export-menu">
              <SecondaryButton label="Word" name="Export as Word" onClick={() => { setExportMenu(false); void pack.exportAs("docx"); }} />
              <SecondaryButton label="PDF" name="Export as PDF" onClick={() => { setExportMenu(false); void pack.exportAs("pdf"); }} />
            </span>
          )}
        </span>
      )}
    </>
  );

  return (
    <div data-testid="briefing-pack" className="band-cards page-stack">
      <HeaderCard
        name={view.subject.title} typeWord="Briefing" icon="briefings"
        facts={[
          { label: "Status", content: <span data-testid="briefing-status">{view.status === "reviewed" ? `Reviewed — ${view.reviewedBy ?? ""}, ${view.reviewedOn ?? ""}` : "AI draft"}</span> },
          { label: "Sensitivity", content: <SensitivityBadge level={view.sensitivity} /> },
          { label: "Made", content: formatDateTime(generatedAt.toISOString()) },
        ]}
        actions={actionButtons}
      />
      {/* Said only to someone who can work on a pack but not export this one; a reader with no such right is told by the AI notice. */}
      {!view.canExport && view.offersAiActions && <p data-testid="briefing-export-refused">{BRIEFING_MESSAGES["MSG-EXPORT-REFUSED"]}</p>}
      <Callout tone="info">{BRIEFING_MESSAGES["MSG-NOT-KEPT"]}</Callout>
      {pack.actionFailure !== undefined && <ErrorState message={wordsOfProblem(pack.actionFailure.problem)} />}
      <div className={wide ? "briefing-layout briefing-layout-wide" : "briefing-layout"} data-testid="briefing-layout">
        {wide && <div className="briefing-left">{nav}</div>}
        <PackDocument pack={view} actions={actions} />
        {wide && <div className="briefing-right">{side}</div>}
      </div>
      {!wide && panel === "sections" && nav}
      {!wide && panel === "evidence" && side}
      {previewing && <PreviewDialog pack={view} onClose={() => setPreviewing(false)} />}
    </div>
  );
}
