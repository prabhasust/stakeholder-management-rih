# Ring-fencing and residency assessment (D14): Ask in Plain English (F-028)

**Needs input.** Drafted by the plan agent for the compliance owner and security lead. Builds on F-019's assessment (`specs/019-assistant-connector-and-ai/ring-fencing-residency.md`): the assistant path and its source check are F-019's and unchanged. F-028 adds a screen on top of that path, a new outcome and a new read route.

## 1. New surfaces where a record can be seen

| Surface | What it can show | Access rule applied | Where decided | Test |
|---|---|---|---|---|
| Ask pane, browser | the reply F-019's ask route gives the signed-in user, nothing more | F-006's one decision on every cited source as the user (F-019 SCK-01 to SCK-07); the assistant's own trimming | the BFF (F-019); the pane decides nothing (FE-14) | T-PANE-03, T-FENCE-01 to T-FENCE-04 |
| Ask pane, Teams tab | the same | the same; same token and code | the BFF | T-TEAMS-01 |
| Source links | opens the record or document page | the record page applies F-006 at the moment of opening (no pre-check from the pane, P-03) | F-006, F-013 | T-FENCE-05 |
| Suggested questions | product wording, no record data | any hub role | the BFF | T-SUGG-01, T-SUGG-02 |
| Decline reply | nothing about any record or person | none needed: fixed text | the BFF | T-DECL-04 |
| **Platform transcripts** (sandbox and live only; E09-28-05) | the raw text of every question and reply, including withheld and declined replies and text about people. One role reads them, whatever its scope | **Not decided by the hub**: the platform keeps them 90 days and the reader role is one role (`SRIH Compliance Reviewer`, configuration `transcripts`). **Interim (stricter): the reader also needs the scope and clearance of the record the text is about** until the compliance owner decides **[Confirm]** (DEC-F028-13); every read is logged (`readsLogged`) | the platform (client environment), recorded by a person | T-HAND-08 (person); T-CONF-01 (setting stated) |

## 2. Ring-fencing checks

- **Same rule on every surface (P7):** the pane adds no access path; it shows only the route's reply. A record the user may not open gives the same "no sources found" as an unknown question, or "the answer could not be shown" with no detail (F-019 PF1).
- **The pane joins the ring-fencing pack (FR-014):** `ask-pane` surface in `tests/security/ring-fencing-surfaces.ts`, checked by `tests/e2e/ask-pane-ring-fence.spec.ts`; the Retail-side probe's Network questions asked from the pane give "no sources found".
- **Fail closed:** the probe counts `declined` as nothing given; an unknown outcome on screen is shown as a non-answer message, never as an answer (the pane shows an answer only for `answered` with ≥ 1 source).
- **No kept reply (P7):** nothing cached or kept in the browser or the hub; the exchanges are cleared when the pane is closed and at sign-out (DEC-F028-05); a reply in flight at either is dropped.
- **Hidden fields:** never in the assistant's knowledge (configuration, T-CONF-02), never in a reply (F-019), swept on screen (T-FENCE-02).
- **Unverified records:** left out (FR-013); O8 open with the client (OI-06).

Simulated evidence is early warning only (CF-21; P18). Real evidence is the sandbox suite run by a person (T-HAND-03), which waits on F-019's open items (OI-03).

## 3. Residency

| Component | Processing location | In Australia? |
|---|---|---|
| Ask pane (browser) | the user's device; served by the web app (workstation now; UST Azure Australian region when F-011 hosts it) | Yes (no hub store) |
| BFF suggested-questions route; ask route | as `services/bff` | Yes |
| CON-11, assistant mock | as F-019 | Yes (mock on loopback, no hub data) |
| SYS-009 Copilot Studio and its models | **not recorded** (F-019 OI-02; catalogue placeholder) | Unknown: sandbox and live refused by CON-11 until recorded Australia and cross-region data movement off (F-019 FR-015). The configuration turns cross-region movement off and lists each feature used, for a person to record (FR-021) |
| Platform transcripts (sandbox and live) | the client's environment **[Confirm]** | Unknown until recorded |
| Configuration file | repository | Yes (no hub data) |
| Build-time content writer (coding agent) | outside Australia, outside the hub boundary | No; covered by WVR-002; synthetic content only (manifest decision 4) |

`check_residency.py`: not run at plan (no component location changed in a register); run at implement.

## 4. For the compliance owner and security lead

- Confirm the Ask pane surface rule above (REG-001 candidate).
- Confirm that SYS-009's location and the transcript store's location are recorded before any sandbox run (REG-002 candidate).
- **[Confirm] (compliance owner, DEC-F028-13):** does the transcript reader's scope and clearance apply to the text it reads? The interim default is the stricter one: yes, the reader needs the scope and clearance of the record as well as the reader role. Decide before the first sandbox run.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/028-ask-in-plain-english/spec.md` | G2-approved | `bd225cda44ea` |
| `governance/semantics/integration-catalogue.yaml` (SYS-009) | 2.7.0 | `1b2e5801a998` |
| `tests/security/ring-fencing-surfaces.ts` (observed only) | merged | `e682861ac97c` |
| `.specify/memory/constitution.md` (P7, P9, P18) | 1.4.0 | `973481983343` |
