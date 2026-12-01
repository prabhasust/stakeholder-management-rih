# F-003 Ring-Fencing and Residency Assessment

## 1. Surfaces

| Surface | Role | Action | Scope | Sensitivity | Refusal test |
|---|---|---|---|---|---|
| Repository pack/seed files | Maintainer or reviewer | Read/write synthetic fixtures | Repository access | Item-level metadata | Non-mock or prohibited data refused |
| F-002 mock status and operations | Mock persona | Create/reset/fault/read | Run and persona | Item-level synthetic | Wrong persona/run returns 401 or 403 |
| Assistant-mock question set | Test/reviewer | Read answer and source | Test-only | general to restricted synthetic | Answer key never shipped to hub |

No product screen or live API surface is added.

## 2. Leak checks

| Check | Result | Evidence |
|---|---|---|
| Seed item counts do not expose real records | Not applicable; synthetic only | Pack reconciliation test |
| Telemetry excludes payload values | Planned in F-002/F-003 test | Payload-free log test |
| Mock run access is isolated | F-002 control; F-003 supplies only metadata | F-002 contract tests |
| Answer key is excluded from hub | Planned boundary check | Repository/package boundary test |

## 3. Where data goes

| Component/store/model | Catalogue/radar entry | Data classes | Processing location | In Australia? |
|---|---|---|---|---|
| Pack generator | Repository tooling | public/general/general-personal/opinion/sensitive/restricted/security | Developer workstation or CI runner | Yes when Australian/approved runner |
| Repository seed files | data/synthetic | same synthetic item classes | Repository | Yes |
| F-002 mock | Existing local mock framework | synthetic item classes | Loopback workstation or CI | Yes |
| Data-writing AI | No live selection | none unless approved | Undecided | Not approved |

## 4. Findings

| ID | Severity | Finding | Requirement | Evidence |
|---|---|---|---|---|
| RF-001 | high | External AI may not process pack data until approved | NFR-AI-01 | FR-023; no AI dependency selected |
| RF-002 | high | Mock seed is not proof of real access enforcement | NFR-INT-11 | Test strategy and plan boundaries |
| RF-003 | medium | Showcase requires named reviewer approval | SYN-SAF-12 | Spec D-002 |

## 5. Decision

**D14 plan assessment:** Build-time repository generation is on a developer workstation or approved Australian/CI runner. The outside coding agent is not hosted in Australia and receives prompts containing only public world facts and real organisation names, with no client information. No prompt or answer-key data enters an Australian hub runtime store by this feature. The residual residency decision requires named-owner acceptance at G3. No compliance approval is inferred by this plan.
