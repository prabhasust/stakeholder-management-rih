// The risk register (F-023 FR-017, FR-020, FR-022, FR-030; UI-02): the risks the user may open as a table, escalated
// first, or as the 5 x 5 matrix, under the same filters. There is no column sorting: the order is the register's.
// Owner, 15 Dec 2026: the look of Home and the capture inbox. The view switch, the way to the escalated risks and every
// filter sit in one panel under a header band; the table and the matrix are panels of their own. The page takes the
// stakeholder list's look (`register-list-page`, register.css), as it is the same kind of list with the same side panel.
import { useSyncExternalStore } from "react";
import { Icon } from "../../shared/components/Icon";
import { InAppLink } from "../../shared/components/InAppLink";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ListPager, showingWords } from "../../shared/records/ListPager";
import { useMayCreate } from "../../shared/records/useMayCreate";
import { EmptyState } from "../../shared/shell/EmptyState";
import { Callout } from "../../shared/theme-components/Callout";
import { FilterPills } from "../../shared/theme-components/FilterPills";
import { Page } from "../../shared/theme-components/Page";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import { navigate, subscribeToPath } from "../../shared/shell/routing";
import { EscalatedRisks } from "./EscalatedRisks";
import { RISK_WORDS } from "./risk-messages";
import { ESCALATED_PATH, NEW_RISK_PATH } from "./risk-paths";
import { filtersOf, modeOf, useRegisterView, type RegisterViewState } from "./risk-register-view";
import { useRiskClient } from "./risk-session";
import { RiskFilterBar } from "./RiskFilterBar";
import { RiskMatrix } from "./RiskMatrix";
import { RiskTable } from "./RiskTable";
import { ListExport } from "../migration/ListExport";
import "../register/register.css";
import "./risks.css";

const MODES = [{ value: "table", label: "Table" }, { value: "matrix", label: "Matrix" }];

function RegisterTable({ state }: { state: RegisterViewState }) {
  const client = useRiskClient();
  const { view, toPage, clearAll } = state;
  const filters = filtersOf(view);
  const cursor = view.page === 1 ? undefined : view.cursorStack[view.page - 2];
  const read = useRegisterRead(`risks:${JSON.stringify([filters, cursor])}`, () => client.listRisks({ ...filters, cursor }));
  const narrowed = view.keyword !== undefined || Object.keys(view.filter).some((name) => name !== "view");
  return (
    <ReadStateView state={read.state} tryAgain={read.tryAgain}>
      {(page) => (
        <>
          <h2 className="risk-heading">Risks ({page.total})</h2>
          {!page.complete && <p role="status">{RISK_WORDS.mayNotBeComplete}</p>}
          {page.rows.length === 0
            // An empty result and a match on hidden risks only look the same.
            ? <EmptyState text={narrowed ? "No risks match these filters" : "No open risks"}
              action={narrowed ? <SecondaryButton label="Clear filters" onClick={clearAll} /> : null} />
            : (
              <>
                <RiskTable rows={page.rows} />
                <ListPager
                  words={showingWords(view.page, page.pageSize, page.rows.length)}
                  hasPrevious={view.page > 1}
                  hasNext={page.nextCursor !== undefined}
                  onPrevious={() => toPage(view.page - 1, view.cursorStack.slice(0, Math.max(view.page - 2, 0)))}
                  onNext={() => toPage(view.page + 1, [...view.cursorStack.slice(0, view.page - 1), page.nextCursor!])}
                />
              </>
            )}
        </>
      )}
    </ReadStateView>
  );
}

/** `/risks?escalated=true` is the escalated list; only the query tells the two apart, so it is watched here. */
export function RiskRegisterPage() {
  const search = useSyncExternalStore(subscribeToPath, () => window.location.search);
  return new URLSearchParams(search).get("escalated") === "true" ? <EscalatedRisks /> : <Register />;
}

function Register() {
  const client = useRiskClient();
  const state = useRegisterView();
  const settingsRead = useRegisterRead("risk-settings", () => client.getRiskSettings());
  const settings = settingsRead.state.status === "ready" ? settingsRead.state.value : undefined;
  const mode = modeOf(state.view);
  const mayCreate = useMayCreate();
  return (
    <section data-testid="risk-register" className="register-list-page risk-register-page compact-tiles" aria-label="Risk register">
      <Page
        description="Risks you can open. Escalated risks come first."
        actions={(
          <>
            {mayCreate && <PrimaryButton label="New risk" onClick={() => navigate(NEW_RISK_PATH)} />}
            <ListExport listId="risks" />
          </>
        )}
      >
        <div className="theme-card band-card risk-controls band-open-below compact-controls">
          <div className="panel-band">
            <span className="panel-band-tile" aria-hidden="true"><Icon name="risks" /></span>
            <div className="panel-band-heading">
              <p className="panel-band-area">Risks</p>
              <h2 className="panel-band-title">Find risks</h2>
            </div>
            <InAppLink path={ESCALATED_PATH} className="risk-escalated-link">See escalated risks</InAppLink>
            <FilterPills label="View" value={mode} options={MODES} onChange={(value) => state.setFilters({ view: value === "table" ? undefined : value })} />
          </div>
          <RiskFilterBar state={state} settings={settings} />
        </div>
        {settings?.matrix === null && <Callout tone="info">{RISK_WORDS.matrixNotSetUp}</Callout>}
        {mode === "table"
          ? <RegisterTable state={state} />
          : <RiskMatrix filters={filtersOf(state.view)}
            onChoose={(likelihood, consequence) => state.setFilters({ view: undefined, likelihood: String(likelihood), consequence: String(consequence) })} />}
      </Page>
    </section>
  );
}
