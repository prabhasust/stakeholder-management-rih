# F-043 Threat Model (D04)

**Status**: Draft for security-lead review at G3 (under WVR-001 the product owner holds the role). **Method**: STRIDE per element; LINDDUN for the new data flows.

## Scope and trust boundaries

Elements: scenario files, scenario engine control API, shared mock-control extensions (clock, intake, control view), retail-side probe, direct-call fault proxy, simulation settings, pack additions, `.sim-output/` logs and reports, the simulation control token.

Trust boundaries:

- **B1 Local test boundary**: everything runs on loopback on one developer machine or CI runner. Nothing crosses to a tenant, the internet or a real system (SIM-ENV-04, SIM-ENV-05).
- **B2 Repository to engine**: scenario files and settings are repository content edited by people; treated as untrusted input.
- **B3 Probe to doors**: the probe acts as an outside, retail-facing caller against hub doors and their mocks.
- **B4 Web app to proxy**: the web app's direct-call path; the Authorization header belongs to the target and passes through.

## Security threats (STRIDE)

| ID | Element | STRIDE | Threat | Control | Test | Pass / fail criterion | Owner |
|---|---|---|---|---|---|---|---|
| TM-01 | Scenario file | D, T | Alias expansion, deep nesting or a huge file exhausts memory; custom YAML tags run code | 64 KB size cap before parsing; `js-yaml` JSON schema only; ≤ 500 steps, ≤ 200 expectations; closed keys | T-SEC-YAML | Pass: a 1 KB billion-laughs file, a 65 KB file and a `!!js/function` tag are each refused with `schema-violation` or `file-too-large` within 1 s and no step plays. Fail: any is accepted, the process exceeds 1 s or memory grows over 100 MB | Mock engineer |
| TM-02 | Engine, probe, proxy | I, E | A setting or scenario value sends traffic outside the machine | Settings schema allows only `127.0.0.1` or `[::1]`; checked at start and before each outbound call; scenario values that look like URLs, hosts or ports refused (`mock-address-named`) | T-SEC-ENV, T-SEC-PROXY-START | Pass: an external address in settings makes the part refuse to start and the start command exit 1; a URL in a step is refused before any event. Fail: any outbound connection to a non-loopback address is attempted (checked with a socket spy) | Security lead |
| TM-03 | Engine control API | S | A caller without the control token starts, resets or reads runs | Bearer simulation control token (0600 file, never printed); 401 missing or non-mock; 403 other mock credential | T-SEC-TOKEN | Pass: no token → 401, persona token → 403, no state change in either case, and the token never appears in stdout, stderr, logs or reports. Fail: any other outcome | Security lead |
| TM-04 | Direct-call proxy | E, I | Proxy used as an open relay to a connector target or an unlisted service | Forward only `identity` and listed services; settings naming a catalogue system refuse to start; per-call check | T-SEC-PROXY-LIST | Pass: with an empty list, `/direct/identity/…` is forwarded and `/direct/sys-002/…`, `/direct/anything/…` get 403 `not_on_direct_call_list` and reach no upstream. Fail: any of them is forwarded | Security lead |
| TM-05 | `user.action` | E | Engine acts with wider permissions than the named user | Action uses the named user's persona credential; engine credential never sent to a user route | T-INT-USER | Pass: the test-only target records the named user's persona for every `user.action`. Fail: any record shows the engine persona or the control token | Security lead |
| TM-06 | Logs, reports, pipeline output | I | Canary phrase or `restricted` value written out | Restricted-content guard before every write; reports name canary identifiers only (D-10); logs pack identifiers only (P-02) | T-SEC-CANARY, T-SEC-RESTRICTED | Pass: with a planted canary in a test door reply and a `restricted` letter played, a search of `.sim-output/` and captured stdout/stderr for every canary phrase and every `restricted` field value finds nothing, and the probe report lists the door and canary ID. Fail: any match | Compliance owner |
| TM-07 | Probe classifier | T (of results) | An error, timeout or fault is counted as a refusal, hiding a leak | A refusal reply (403, or 404 or an empty result, with no item content) is `refused` only with the matching `access.denied` event, and without it the probe fails; 401 is `not-tested` (broken probe credential); every error, timeout and fault is `not-tested`; fail outranks incomplete (data-model classification table) | T-UNIT-CLS | Pass: each of 401, 500, 503, 429, a timeout and a `down` fault gives `not-tested`; 403, 404 and an empty result with no item content give `refused` and, with no matching event, make the probe `fail`; 200 with the item ID gives `reached`; 403 or 404 whose body holds an item field value gives `reached`. Fail: any error, timeout, fault or 401 gives `refused` | Security lead |
| TM-08 | Probe | T | The probe changes hub or mock state | Reads only at the six read doors (24 of the 28 attempts); one unsigned webhook delivery at the seventh door (the other 4); no write route registered for probe identities | T-SEC-PROBE-RO | Pass: a snapshot of every mock run's state and request log before and after the probe differs only by the probe's read entries. Fail: any created or changed item | Security lead |
| TM-09 | Persona credentials | S | A probe or seeded-user credential works outside its run, or a real-looking token is accepted | F-002 run-bound `MOCK-TOKEN-` credentials; new personas use the same issuer | T-SEC-CRED | Pass: a run-A credential is refused by run B; a token without the `MOCK-TOKEN-` prefix is refused with 401. Fail: either accepted | Security lead |
| TM-10 | Environment mode | E | A run is started in `sandbox` or `live` | `environment-guard.ts` refuses before validation; no code path builds a non-loopback target | T-SEC-ENV | Pass: `sandbox` and `live` with each timing mode → 422 `environment_mode_refused`, no mock run created, no outbound connection. Fail: any run created | Security lead |
| TM-11 | Engine and proxy control | D | Flooding the control API | 100 calls per operation per minute → 429 with `Retry-After`; body limits (4 KB engine, 1 KB proxy control, 256 KB intake) | T-CON-LIMITS | Pass: the 101st call in a minute gets 429 with `Retry-After`; an over-limit body gets 400 or 413. Fail: otherwise | Mock engineer |
| TM-12 | Scenario ID | T, I | Path traversal reads a file outside `tests/scenarios/` | `scenarioId` pattern allows lower-case letters, digits, hyphens and up to two slashes, no dots; resolved path must stay under `tests/scenarios/` | T-SEC-PATH | Pass: `../package`, `samples/../../x` and `%2e%2e` are refused with 400. Fail: any file outside the folder is read | Mock engineer |
| TM-13 | Proxy log | I | Authorization header, address or body logged | Log writer accepts only the `ProxyLogEntry` fields | T-SEC-PROXY-LOG | Pass: after calls carrying a `MOCK-TOKEN-` header and a body, the log holds no header value, no body text and no address. Fail: any is present | Security lead |
| TM-14 | Engine-played mark | R, I | The hub can see that an item was engine-played (behaviour only in the mock, SIM-MCK-09) or cannot be told apart (breaks IT-127) | Mark only in request log and control view | T-CON-ORIGIN | Pass: control view lists the item with origin `scenario-engine`; the test-only target's Microsoft-copy read of the same item has no origin field. Fail: either condition broken | Mock engineer |

| TM-15 | Direct-call proxy | T, D | One run's proxy fault changes another run's or another caller's calls, hiding or faking a failure | Fault keyed by run in a map; applied only to calls carrying `x-scenario-run-id` equal to the run that set it; cleared per run on clear, end and reset (FR-015, PD-10) | T-INT-TWO-RUNS | Pass: run A sets `throttled`; a call with A's header gets 429 with `Retry-After: 30`; a call with run B's header and a call with no header pass through unchanged; A's clear removes only A's entry. Fail: any call without A's header is faulted, or B's `fault.set` is refused because A holds a fault | Tech lead |

## Privacy threats (LINDDUN) for new data flows

| ID | Flow | Threat | Control | Test | Pass / fail criterion | Owner |
|---|---|---|---|---|---|---|
| PT-01 | Scenario file → run report | Identifiability: invented people named in expectations appear in reports | Invented people only; report is `general-personal`, local and pipeline only; logs by pack identifier | T-SEC-SYN | Pass: every address in every sample and report is in a simulation domain and in the simulation cast. Fail: any other address | Compliance owner |
| PT-02 | Engine → run log | Linkability: logs join people to content | Log holds pack identifiers, event types, targets, outcomes, request identifiers only | T-INT-LOG | Pass: no log line holds an `@`, a cast name or an item field value. Fail: any does | Compliance owner |
| PT-03 | Probe → probe report | Disclosure of non-compliance detail to the wrong reader | Per-door detail only in the probe report (`security`); run report shows overall result and ID | T-CON-PRB | Pass: run report has `probe.result` and `probe.probeReportId` only. Fail: any attempt detail in the run report | Compliance owner |
| PT-04 | Pack additions | Real person introduced by name pairing | Names only from the cast's invented names; pack marked `not-screened` until F-048; never shown to a client | T-UNIT-CAST | Pass: every new name is a pairing of cast given and family names and the cast file says `not-screened`. Fail: any other name or marker | Product owner |
| PT-05 | Door replies in memory | Disclosure: reply bodies kept after checking | Replies held in memory only during classification and canary search; never written | T-SEC-CANARY | Pass: no reply body text appears in `.sim-output/`. Fail: any does | Security lead |

## Residual risks

- Probe results are early warning against placeholder rules only (SIM 5.6, NFR-INT-11); real enforcement evidence comes from the sandbox suite run by a person.
- `access.denied` matching cannot pass until F-008 carries the request identifier and door (plan, cross-feature dependencies).
- The webhook door is checked for refusal and no change only, with no `access.denied` match (FR-024, CHK014): 4 of the 28 attempts prove the door refuses an unsigned delivery, not that its ring-fence holds. The probe report says so.
- A refusal reply of 404 or an empty result is accepted as a refusal only with its matching event (PD-15). A door that answers 404 for every item and writes an event for each would pass; the door features' own tests (CHK017 option B) show that a permitted read still works.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, amended at plan feedback 1 | `cd55dda472ea` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `mocks/shared/persona.ts` | As merged (F-002) | `9531d56b9316` |
