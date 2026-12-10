// F-027 T051 (FR-017; contracts/dashboards-ui.md section 2): the Export button and its three kinds of file. It is drawn
// only for a viewer who holds the right to export; the backend refuses anyone else in any case.
import { useId } from "react";
import { SECONDARY_BUTTON_CLASS } from "../../shared/components/SecondaryButton";
import { useMenuButton } from "../../shared/components/useMenuButton";
import { DASHBOARD_WORDS } from "./dashboard-messages";
import type { ExportFormat } from "./reports-client";

const CHOICES: ReadonlyArray<{ format: ExportFormat; label: string }> = [
  { format: "xlsx", label: "Excel" },
  { format: "docx", label: "Word" },
  { format: "pptx", label: "PowerPoint" },
];

export function ExportMenu({ isBusy, onChoose }: { isBusy: boolean; onChoose: (format: ExportFormat) => void }) {
  const menuId = useId();
  const { isOpen, toggle, close, buttonRef, menuRef, onKeyDown } = useMenuButton();

  return (
    <div className="more-actions export-menu">
      {/* Not disabled while busy: a disabled button would drop the keyboard's focus. A second press is ignored. */}
      <button ref={buttonRef} type="button" className={SECONDARY_BUTTON_CLASS} aria-haspopup="menu" aria-expanded={isOpen}
        aria-controls={menuId} aria-busy={isBusy} onClick={toggle}>
        {isBusy ? DASHBOARD_WORDS.exporting : "Export"}
      </button>
      {isOpen && (
        <ul ref={menuRef} role="menu" id={menuId} className="panel-list" onKeyDown={onKeyDown}>
          {CHOICES.map(({ format, label }) => (
            <li key={format} role="none">
              <button type="button" role="menuitem" onClick={() => { close(); onChoose(format); }}>{label}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
