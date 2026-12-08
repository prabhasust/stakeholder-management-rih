// The top of the sidebar (F-051 FR-034; design-system.md 4): the product mark, the app name from the profile, and
// the tagline that says what the hub is for.
import type { ShellWebSettings } from "../../../shared/config/web-settings";
import { ProductMark } from "./ProductMark";

export function SidebarBrand({ shell }: { shell: ShellWebSettings }) {
  return (
    <div className="sidebar-brand">
      <ProductMark appName={shell.appName.value} altText={shell.logo.altText.value} />
      <div className="sidebar-brand-words">
        <span className="shell-app-name" data-testid="shell-app-name">{shell.appName.value}</span>
        <span className="sidebar-tagline">Relationship intelligence</span>
      </div>
    </div>
  );
}
