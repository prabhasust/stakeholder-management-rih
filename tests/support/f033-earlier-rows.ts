// What F-033 (pack 2.18.0) changes in a row an earlier feature wrote, so the earlier-row-unchanged checks can leave out
// exactly that and nothing else (pr feedback 1, decision 4). Every earlier row is still compared in full except for the
// values named here. A check never skips a row, and never ignores a column the list below does not name.
//
// 1. `srih_source` of the one unverified person and the one unverified organisation: now `aria-extract` (CR-F033-06 E).
// 2. The setting `access.hiddenFields` (PACK-SET-012) now also lists `sessionProposal.proposedValues`, the one opinion
//    field F-033's new table adds (CR-F033-01 D). The rest of the list is compared as it was.

/** The one hidden field F-033 adds to the setting `access.hiddenFields`. */
export const F033_HIDDEN_FIELD = "sessionProposal.proposedValues";

type Form = Record<string, unknown>;

/** The setting form with F-033's hidden field taken out of its list; any other form is returned as it is. */
export function withoutF033HiddenField(form: Form | undefined): Form | undefined {
  if (form === undefined || form.srih_key !== "access.hiddenFields" || typeof form.srih_value !== "string") return form;
  const list = JSON.parse(form.srih_value) as string[];
  return { ...form, srih_value: JSON.stringify(list.filter((field) => field !== F033_HIDDEN_FIELD)) };
}

/** Whether an earlier row is one whose `srih_source` F-033 changed (the unverified person or organisation). */
export function isF033SourceChange(earlierForm: Form): boolean {
  return earlierForm.srih_verified === false && earlierForm.srih_source === "synthetic pack";
}

/** The form with F-033's one `srih_source` change left out, for a row that holds it. */
export function withoutF033Source(form: Form | undefined, earlierForm: Form): Form | undefined {
  if (!isF033SourceChange(earlierForm)) return form;
  const { srih_source: _source, ...rest } = form ?? {};
  return rest;
}

/** Both of F-033's changes left out of `form`, judged by what the earlier row held. */
export function withoutF033Changes(form: Form | undefined, earlierForm: Form): Form | undefined {
  return withoutF033HiddenField(withoutF033Source(form, earlierForm));
}
