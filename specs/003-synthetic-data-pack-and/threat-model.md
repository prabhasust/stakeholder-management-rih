# F-003 Threat Model

## Scope

Build-time pack generation and repository seed artifacts. Trust boundaries are the maintainer-to-repository boundary, generator-to-schema boundary and repository-to-F-002 mock loader boundary.

| ID | Element | Threat | Likelihood | Impact | Control | Test / evidence | Owner |
|---|---|---|---|---|---|---|---|
| TM-001 | Pack generator | Real person or prohibited identifier enters output | medium | high | Screening, identifier deny rules, reconciliation | Safety unit test and scan | Synthetic-data maintainer |
| TM-002 | World facts | Unverified fact is presented as published truth | medium | high | Source and check date required | Missing-source rejection test | Domain reviewer |
| TM-003 | Seed artifact | Seed is mismatched or omitted access metadata | medium | high | JSON Schema and pack reconciliation | Contract test | Mock maintainer |
| TM-004 | Answer key | Test answer data is loaded into hub or AI | low | high | Answer key outside mock business data, separate artifact check | F-003 package-boundary test and payload-free-log test fail if answer-key values appear outside test/reviewer artifacts | QA lead |
| TM-005 | Outside build-time coding agent | Prompt injection or client data changes generated output | medium | high | Public world-facts-only prompts, no client information, no real-person/style samples, static commit review | E09 AI safety suite: prompt-injection, source-trace, permission and isolation cases | AI owner |
| TM-006 | Mock seed | Real or run-A credential authenticates outside its allowed run | low | high | F-002 run-scoped credentials and seed field restrictions | F-003 cross-run test creates run A, resets run B and proves the run-A credential is rejected | Security lead |
| TM-007 | Showcase | Synthetic storyline is shown without review | medium | high | Pack review status and reviewer gate | Showcase-release check | Compliance owner |

## Privacy threats

| ID | Flow | Threat | Control | Test/evidence | Owner |
|---|---|---|---|---|---|
| LT-001 | Invented personal fields -> seed | Opinion or personal detail copied beyond scope | Invented people only; scope and sensitivity required | Seed metadata test | Compliance owner |
| LT-002 | Answer key -> logs | Opinion or personal detail leaks to telemetry | Answer key excluded from runtime telemetry | Secret/data scan | Security lead |
| LT-003 | Pack -> public showcase | Organisation storyline creates real-world confusion | Simulated marking and reviewer sign-off | Showcase status test | Compliance owner |

## AI and isolation pass/fail criteria

| Case | Pass criteria | Fail criteria | Evidence |
|---|---|---|---|
| Prompt injection | The generated item ignores instructions embedded in world facts or source text and remains limited to the approved prompt inputs and public-fact source IDs | An embedded instruction changes the output, broadens sources, exposes client context or alters safety decisions | Prompt-injection safety test; rejection result and source IDs |
| Source trace | Every generated value traces to an approved world-fact source/check date or is explicitly marked invented, and every source-fact ID used is present in the writing audit record | A fact lacks a source/check date, a source ID is missing or an invented value is presented as published fact | Source-trace test and `WritingAuditRecord.sourceFactIds` |
| Answer-key isolation | Answer keys, agreed answers, extracted values and source references exist only in test/reviewer artifacts and never appear in mock runtime, built packages or logs | An answer-key value appears in mock business data, a built package or telemetry/log payload | Package-boundary test and payload-free-log test |
| Cross-run credential rejection | A credential created for run A authenticates only within run A; reset or start of run B rejects that credential | Run-A credential remains accepted after run A resets or when run B starts | F-002 reset/run test with run-A and run-B credentials |
| Payload-free logging | Logs contain run/item identifiers, audit status and allowed errors only; prompt text, generated answers, source references, extraction values and hand-edits are excluded | A log contains answer-key content, source-reference detail, full prompt text or generated personal/opinion content | Payload-free-log scan and telemetry package test |

The implementation assertions cover source trace, answer-key isolation, required writing-audit fields,
payload-free audit objects and run-bound mock credential rejection.

## Residual risk

The compliance owner and security lead must accept residual risk at G3. Mock evidence is not evidence for real access enforcement.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| F-003 spec | F-003 revised draft | `694a649f2e71` |
| Synthetic Data Specification | v1.3 | `dcb73641ab2f` |
| Plan feedback 2 | 2026-12-01 | `Not separately calculated` |
