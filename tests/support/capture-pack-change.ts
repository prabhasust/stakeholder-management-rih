// F-018 changes one earlier seed record on purpose: the setting `access.hiddenFields` gains the capture note text,
// because settings that do not hide every opinion field are unusable (F-006 FR-010; CR-F018-02 part C). The tests
// that compare today's seed with an earlier pack take that one entry out before comparing; everything else must match.

/** The record as it was before F-018: any record but the hidden-fields setting is returned as it is. */
export function withoutCaptureNoteField(form: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
  if (form?.srih_key !== "access.hiddenFields") return form;
  const hidden = JSON.parse(String(form.srih_value)) as string[];
  return { ...form, srih_value: JSON.stringify(hidden.filter((field) => field !== "captureItem.noteText")) };
}
