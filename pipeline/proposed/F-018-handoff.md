# F-018 hand-off: pipeline additions and work for a person (T080)

**Feature:** F-018 capture. **Mode of every job below:** simulated (mocks, no tenant).

## What to install

`pipeline/proposed/ci-f018-additions.yml` holds three jobs. A person adds them to `.github/workflows/ci.yml` (or installs
the file beside it). Nothing under `.github/` was written.

| Job | Command | Why |
|---|---|---|
| `capture-offline` | `npm test -- --config vitest.capture-offline.config.ts --maxWorkers=3` | The capture suites with no network beyond this computer (TS-43) |
| `capture-matching-browser` | `npm run test:e2e:capture-matching` | Browser tests with calendar matching switched on by the harness; it ships off (DEC-F018-27) |
| `capture-performance` | `npm run test:perf:capture` | The quick speed check (WVR-PERF-01) |

Who installs it: the tech lead. To make a job required, the product owner adds its name to the branch rule.

## Read this before you make the jobs required

- `capture-offline` is **red** on one test until a person has written the two review records for pack 2.15.0:
  `capture-pack` "every seed records the new pack version". The records are
  `governance/approvals/004-sign-in-with-entra/directory-review-GEN-021.yaml` and
  `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R11.yaml`. Then raise the label
  (see `specs/018-capture/implementation-notes.md`, "T020 waits for a person").
- The ordinary `npm test` job is also red on `record-door-conventions` until a person decides about the two capture
  doors that take no Idempotency-Key (implementation notes, "Needs a decision").
- Also for a person: the secret scan (`gitleaks`) and the Spectral lint of the capture contract (T002).

## What a person must still run in sandbox mode

Mock results are early warning, never proof (NFR-INT-11). Evidence for these comes from a real service.

1. **Calendar parity (TS-46)**, after OI-01 and OI-F017-03: `iCalUId` is the same in every attendee's copy of one
   meeting and differs for each occurrence of a series.
2. **The contract tests capture uses, with the same results** (FR-033; Story 10 scenario 5): record store
   (`tests/contract/record-store-capture.test.ts`, `record-store-confirmed-create.test.ts`), mail and documents
   (`tests/contract/capture-parity.test.ts` and F-017's and F-007's own sandbox suites).
3. **RS-05 is judged at the end of a change set.** A confirm creates the interaction already confirmed, with its people
   links in the same change set. The records mock was changed to judge the rule when the whole set is in. The real store
   must behave the same: a confirmed create with its links succeeds, one without them is refused and nothing of the set is
   kept, and a single confirmed create is still refused. If it cannot, the hub must create a draft and confirm it as one
   more write, which changes the change-set sizes of TS-49.
4. **The labels credential stand-in is simulated only.** In the local start, `documentStoreFor` gives the labels mock the
   run's own credential in place of the user's token. Outside simulated mode `documentStoreFor` is absent and kept files
   stay waiting. Before sandbox filing: wire the real labels connector with the user's delegated token, and confirm no
   stand-in credential can be configured there.
5. **Dataverse ownership settings** for the five capture tables (user-owned, User depth only; data-model section 8,
   OI-10), and the access-settings impact preview, which counts these tables as the service identity.
6. **App registration (threat T-25)**, only after the security lead approves OI-02: it lists only Microsoft's Teams and
   Outlook client ids for the hub's own API, and no Graph scope.
7. **The [Confirm] items of DEC-F018-19**: manifest schema (the Teams package uses 1.17), icons, nested app
   authentication in Teams and Outlook, item-id conversion, `ReadItem`, hidden-tab timer slowing.
8. **Real clients (NFR-UX-02)**: Teams desktop, Teams mobile and Edge, with picture TM-01. Picture AI-01 and the add-in
   checks wait for DEC-F018-13: the add-in is not built.
