// The header's quick create (+) (F-013 FR-021). Shown only when a feature has registered a create action and the user's
// access allows `create` on its class; otherwise nothing is rendered and, with nothing registered, nothing is asked.
// A failed access call shows nothing: the menu is a guide, and every create door decides again on the server.
import { useEffect, useId, useState } from "react";
import { allowedQuickCreates, useQuickCreateEntries, type QuickCreateEntry } from "./quick-create-registry";
import type { MyAccessActions } from "./records-client";

export function QuickCreate({ getMyAccess }: { getMyAccess?: () => Promise<MyAccessActions> }) {
  const registered = useQuickCreateEntries();
  const [allowed, setAllowed] = useState<QuickCreateEntry[]>([]);
  const [open, setOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    if (registered.length === 0 || getMyAccess === undefined) {
      setAllowed([]);
      return;
    }
    let current = true;
    getMyAccess().then(
      (access) => { if (current) setAllowed(allowedQuickCreates(registered, access.actions)); },
      () => { if (current) setAllowed([]); },
    );
    return () => { current = false; };
  }, [getMyAccess, registered]);

  if (allowed.length === 0) return null;
  return (
    <div className="quick-create" data-testid="quick-create">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen(!open)}>
        <span aria-hidden="true">+ </span>Create
      </button>
      {open && (
        <ul role="menu" id={menuId} style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {allowed.map((entry) => (
            <li key={entry.label} role="none">
              <button type="button" role="menuitem" onClick={() => { setOpen(false); entry.run(); }}>{entry.label}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
