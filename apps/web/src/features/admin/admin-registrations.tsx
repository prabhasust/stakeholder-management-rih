// What the admin features put in the shell (F-034 CR-07): the pages of the Admin and Access report items. The admin area owns
// the addresses under `/admin` (a section is `/admin/usage`); an address that is no section has no page. Returns the call that
// takes both away.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerFeaturePage } from "../../shared/shell/feature-pages";
import { isAdminAddress } from "./admin-paths";

// Each page is its own chunk, loaded when someone opens it, so the first load stays inside F-010's budget (NFR-PERF-02).
const AdminArea = lazy(() => import("./AdminArea"));
const AccessReportPage = lazy(() => import("../access-report/AccessReportPage"));

export function registerAdminPages(): () => void {
  const removeAdmin = registerFeaturePage("admin", {
    ownsSubPaths: true,
    render: (path) => (isAdminAddress(path)
      ? { title: "Admin", content: <Suspense fallback={<LoadingState />}><AdminArea path={path} /></Suspense> }
      : null),
  });
  const removeReport = registerFeaturePage("access-report", {
    ownsSubPaths: false,
    render: () => ({ title: "Access report", content: <Suspense fallback={<LoadingState />}><AccessReportPage /></Suspense> }),
  });
  return () => { removeAdmin(); removeReport(); };
}
