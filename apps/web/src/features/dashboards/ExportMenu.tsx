// F-027 T051 (FR-017; contracts/dashboards-ui.md section 2): the Export button and its three kinds of file. It is drawn
// only for a viewer who holds the right to export; the backend refuses anyone else in any case.
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { SECONDARY_BUTTON_CLASS } from "../../shared/components/SecondaryButton";
import { DASHBOARD_WORDS } from "./dashboard-messages";
import type { ExportFormat } from "./reports-client";

const CHOICES: ReadonlyArray<{ format: ExportFormat; label: string }> = [
  { format: "xlsx", label: "Excel" },
  { format: "docx", label: "Word" },
  { format: "pptx", label: "PowerPoint" },
];

export function ExportMenu({ isBusy, onChoose }: { isBusy: boolean; onChoose: (format: ExportFormat) => void }) {
  const [isOpen, setOpen] = useState(false);
  const menuId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);

  // On open, focus moves to the first choice, so the keyboard can use the menu at once.
  useEffect(() => {
    if (isOpen) menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [isOpen]);

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") return close();
    // Tab leaves the menu as it would any control; the menu closes behind it.
    if (event.key === "Tab") return setOpen(false);
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const items = Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const step = event.key === "ArrowDown" ? 1 : -1;
    items[(items.indexOf(document.activeElement as HTMLElement) + step + items.length) % items.length]?.focus();
  };

  return (
    <div className="more-actions export-menu">
      {/* Not disabled while busy: a disabled button would drop the keyboard's focus. A second press is ignored. */}
      <button ref={button} type="button" className={SECONDARY_BUTTON_CLASS} aria-haspopup="menu" aria-expanded={isOpen}
        aria-controls={menuId} aria-busy={isBusy} onClick={() => setOpen(!isOpen)}>
        {isBusy ? DASHBOARD_WORDS.exporting : "Export"}
      </button>
      {isOpen && (
        <ul ref={menu} role="menu" id={menuId} className="panel-list" onKeyDown={onKeyDown}>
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
