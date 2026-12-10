// The access-report page (F-034 FR-036; contracts/admin-area-ui.md section 6), for the compliance reviewer only: the role check
// is the shell's. The period form and the table come in T037; until then this is the page's frame.
import { Card } from "../../shared/theme-components/Card";
import { Page } from "../../shared/theme-components/Page";

export default function AccessReportPage() {
  return (
    <div data-testid="access-report">
      <Page>
        <Card>
          <p>The access report is not built yet.</p>
        </Card>
      </Page>
    </div>
  );
}
