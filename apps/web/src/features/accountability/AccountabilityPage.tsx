// F-026 T036 (FR-001, FR-006, FR-014, FR-015, FR-016; contracts/accountability-screens-ui.md UI-03, UI-07): the view's page.
// It reads the view and the filters from the address, asks the backend-for-frontend for one page, and shows it grouped by
// owner, with the total in words and the filters stated in words. Every number shown is the backend's, over the items
// this user may open. The states are F-013's: loading, F-013's error words with "Try again", and one empty sentence that
// is the same whether nothing exists or nothing is visible (FR-015). The folder holds no CSS: shared parts only.
import { useState, useSyncExternalStore } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ListPager, showingWords } from "../../shared/records/ListPager";
import { problemMessage } from "../../shared/records/problem-messages";
import { EmptyState } from "../../shared/shell/EmptyState";
import { navigate, subscribeToPath } from "../../shared/shell/routing";
import { Callout } from "../../shared/theme-components/Callout";
import { FilterChips } from "../../shared/theme-components/FilterChips";
import { Page } from "../../shared/theme-components/Page";
import { useRegisterRead } from "../register/useRegisterRead";
import type { AccountabilityClient, AccountabilityListPage } from "./accountability-client";
import { ACCOUNTABILITY_WORDS, droppedFilterWords, STATUS_FILTER_WORDS, totalWords } from "./accountability-messages";
import { addressOf, pathOf, type AccountabilityAddress } from "./accountability-paths";
import { AccountabilityOwnerList } from "./AccountabilityOwnerList";
import "../register/register.css";

type AppliedFilters = AccountabilityListPage["appliedFilters"];

/** The applied filters in words, one removable chip each; the default status is said in words with nothing to remove. */
function AppliedFilterLine({ applied, address }: { applied: AppliedFilters; address: AccountabilityAddress }) {
  const chips = [
    ...(applied.owner ? [{ key: "owner", label: `Owner: ${applied.owner.displayName}` }] : []),
    ...(applied.stakeholder ? [{ key: "stakeholder", label: `Stakeholder: ${applied.stakeholder.displayName}` }] : []),
    ...(applied.role ? [{ key: "role", label: `Role: ${applied.role.name}` }] : []),
    ...(applied.status !== "all-open" ? [{ key: "status", label: STATUS_FILTER_WORDS[applied.status] }] : []),
  ];
  const without = (key: string): AccountabilityAddress => (key === "stakeholder"
    ? { ...address, stakeholder: undefined, stakeholderKind: undefined }
    : { ...address, [key]: undefined });
  return (
    <div data-testid="applied-filters">
      {applied.status === "all-open" && <p className="register-count">{STATUS_FILTER_WORDS["all-open"]}</p>}
      <FilterChips chips={chips} onRemove={(key) => navigate(pathOf(without(key)))} onClear={() => navigate(pathOf({ view: address.view }))} />
    </div>
  );
}

/** One page of the list, with the notes the reply calls for and the pager. */
function ListPageView({ page, address, pageNumber, continuedOwnerKey, onPage }: {
  page: AccountabilityListPage; address: AccountabilityAddress; pageNumber: number; continuedOwnerKey?: string;
  onPage: (move: "previous" | "next") => void;
}) {
  return (
    <>
      <p className="register-count" data-testid="accountability-total">{totalWords(page.total)}</p>
      <AppliedFilterLine applied={page.appliedFilters} address={address} />
      {page.droppedFilters > 0 && <Callout tone="info">{droppedFilterWords(page.droppedFilters)}</Callout>}
      {!page.complete && <Callout tone="amber">{ACCOUNTABILITY_WORDS.cutShort}</Callout>}
      {page.rows.length === 0 ? (
        <div data-testid="accountability-empty">
          <EmptyState text={ACCOUNTABILITY_WORDS.noMatch}
            action={<SecondaryButton label={ACCOUNTABILITY_WORDS.clearFilters} onClick={() => navigate(pathOf({ view: address.view }))} />} />
        </div>
      ) : (
        <>
          <AccountabilityOwnerList rows={page.rows} continuedOwnerKey={continuedOwnerKey} />
          <ListPager
            words={showingWords(pageNumber, page.pageSize, page.rows.length)}
            hasPrevious={pageNumber > 1}
            hasNext={page.nextCursor !== undefined}
            onPrevious={() => onPage("previous")}
            onNext={() => onPage("next")}
          />
        </>
      )}
    </>
  );
}

/** Where the reader is in the pages of one address: the cursors that led here, and the owner each page ended with. */
interface Paging { forPath: string; cursors: string[]; lastOwners: string[] }

function ListArea({ client, address }: { client: AccountabilityClient; address: AccountabilityAddress }) {
  const path = pathOf(address);
  const [paging, setPaging] = useState<Paging>({ forPath: path, cursors: [], lastOwners: [] });
  // A new address starts again at page 1.
  const current = paging.forPath === path ? paging : { forPath: path, cursors: [], lastOwners: [] };
  const cursor = current.cursors.at(-1);
  const read = useRegisterRead(`accountability:${path}:${cursor ?? ""}`, () => client.listItems({ ...address, arrange: "owner", cursor }));
  if (read.state.status === "loading") return <LoadingState />;
  if (read.state.status === "failed") {
    const message = problemMessage(read.state.kind, "read");
    // UI-07: a busy hub is asked again too, not only an error.
    const mayTryAgain = message.action === "try_again" || read.state.kind === "throttled";
    return <ErrorState message={message.lines.join(" ")} onTryAgain={mayTryAgain ? read.tryAgain : undefined} />;
  }
  const page = read.state.value;
  const onPage = (move: "previous" | "next") => setPaging(move === "next"
    ? { forPath: path, cursors: [...current.cursors, page.nextCursor!], lastOwners: [...current.lastOwners, page.rows.at(-1)?.owner?.id ?? "no-owner"] }
    : { forPath: path, cursors: current.cursors.slice(0, -1), lastOwners: current.lastOwners.slice(0, -1) });
  return <ListPageView page={page} address={address} pageNumber={current.cursors.length + 1} continuedOwnerKey={current.lastOwners.at(-1)} onPage={onPage} />;
}

/** The page's name is the navigation item's title (F-010), shown by the shell as the one h1. */
export function AccountabilityPage({ client, title = "Accountability" }: { client: AccountabilityClient; title?: string }) {
  const search = useSyncExternalStore(subscribeToPath, () => window.location.search);
  const address = addressOf(search);
  return (
    <section data-testid="accountability-page" aria-label={title}>
      <Page description={ACCOUNTABILITY_WORDS.description}>
        <ListArea client={client} address={address} />
      </Page>
    </section>
  );
}
