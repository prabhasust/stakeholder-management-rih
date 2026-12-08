// "Workspace / <page>" in the top bar (design-system.md 4). It says where you are; the sidebar is how you move.
import "./theme-components.css";

export function Breadcrumb({ current }: { current: string }) {
  return (
    <p className="breadcrumb" data-testid="header-breadcrumb">
      Workspace <span aria-hidden="true">/</span> <strong>{current}</strong>
    </p>
  );
}
