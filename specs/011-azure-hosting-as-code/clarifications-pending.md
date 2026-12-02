# Pending Clarifications

No question is open. Q1 to Q3 were raised at specify; Q4 and Q5 were added by the headless clarify
run on 2026-12-01 (focus: security). All five were decided at the G2 review on 2026-12-01 by the
product owner, who also holds the security lead, compliance owner, cost owner and UST platform owner
roles under waiver WVR-001 (`review/spec-feedback-1.md`). Each answer is recorded in `spec.md` as a
decision (D-01 to D-05), and no clarification marker remains in the spec. The options are kept below
as the record of what was weighed.

## 1. How the mock hub is reached (Q1)

**Question:** Which callers may reach the shared mock hub in the UST internal environment, and by which route?

**Why it matters:** AZ-08 and NFR-SEC-N01 allow one published entry point per environment, serving the web app and the backend-for-frontend, and no other component reachable from the internet. The mock hub serves three environments (SIM-MCK-02). Code connectors in the custom services are the normal route to a mock, but a flow may call a mock through a Power Platform custom connector (SIM-MCK-03), and that caller sits outside the environment's private network. The showcase also uses each mock's status page (SIM-MCK-07). Spec reference: FR-021; Story 4 scenario 5.

**Options:**
- A. Private only. The mock hub is reachable only from the custom components of the three simulation environments, over private routes. A flow that must call a mock, or any other caller, needs a route that the plan lists and the security lead approves. The status page is seen through the hub's own components.
- B. Through each environment's one published entry point. The mock hub sits behind the existing entry point, on its own route, protected by the mock key or token (SIM-MCK-04). Flows can reach it; the internet can reach the route but not without a key.
- C. Its own second published entry point, limited to listed callers. This adds a published entry point for a simulation component, which AZ-08 does not list.

**Recommended default:** A.

**Status:** Decided 2026-12-01: **option A** (decision D-01). The mock hub is private only, reachable from the custom components of the three simulation environments. Any other caller needs a route the plan lists. Owner: product owner (as security lead).

## 2. Security events and people's access in the UST internal profile (Q2)

**Question:** In the UST internal environment there is no client security monitoring tool and no client identity team. Where do the hosting's security events go, and which groups and elevation route give people access to the subscription?

**Why it matters:** AZ-17 and NFR-SEC-L02 send security events to "the client's security monitoring tool". AZ-07, NFR-SEC-A05 and FS-ACC-10 give people access through groups and just-in-time elevation "using the client's licensed identity features", with no standing access for UST support. SIM-ENV-03 limits the simulation to named UST staff and invited client viewers. Spec reference: FR-016, FR-018; Story 3 scenarios 9 and 11.

**Options:**
- A. Security events go to a log store in the UST subscription in an Australian region, reviewed by a named UST owner. People get access only through UST Entra ID groups named in the profile; changes to resources need just-in-time elevation through UST's identity features; no group has standing write access. Client viewers have no access to the subscription.
- B. As A, and the hub's own security events also go to the security monitoring mock (CON-13, built by F-008), so the hub's sending path is exercised in simulated mode.
- C. Security events go only to the security monitoring mock (CON-13). People's access as in A.

**Recommended default:** B.

**Status:** Decided 2026-12-01: **option B** (decision D-02). Security events go to a log store in the UST subscription in an Australian region, and the hub's own security events also go to the CON-13 mock. Access only through UST Entra ID groups named in the profile, with just-in-time elevation and no standing write access. Owner: product owner (as security lead and UST platform owner).

## 3. Who delivers the deployment pipeline (Q3)

**Question:** Which feature delivers the deployment pipeline that AZ-12, AZ-13 and NFR-ARC-05 need?

**Why it matters:** The brief claims AZ-01 to AZ-18 but puts "applying anything to a subscription" out of scope. F-001 delivers a pipeline that runs checks only, and no feature in `features.yml` delivers deployment. Spec reference: Scope coverage rows AZ-12, AZ-13, NFR-ARC-05.

**Options:**
- A. Keep deployment out of F-011. The product owner assigns the deployment pipeline to a new or existing feature through replanning. F-011 covers only the infrastructure side of AZ-13: each environment's profile names its own deploying identity, and the hosting description gives that identity rights to that environment only.
- B. Add a proposed deployment pipeline to F-011, written under `pipeline/proposed/` for a person to install, never run by an agent. This widens F-011's scope.
- C. Leave AZ-12, AZ-13 and NFR-ARC-05 deferred with no owner until the pilot readiness feature (F-036).

**Recommended default:** A.

**Status:** Decided 2026-12-01: **option A** (decision D-03). AZ-12, the pipeline part of AZ-13 and NFR-ARC-05 are carried by a deployment feature the product owner adds at the next replanning. Owner: product owner.

## 4. Where a filled profile's real identifiers are kept (Q4)

**Question:** Once a person fills the profile, it would hold the real tenant identifier, subscription identifiers, access groups and alert recipients. May that be committed under `environments/`, or must the real values be kept outside the repository?

**Why it matters:** `environments/` is a folder in this repository; everyone with read access, and every copy, would hold the values. The answer shapes the schema, the check (FR-005) and the plan's threat model. Spec reference: FR-003, FR-020, FR-023, FR-025.

**Options:**
- A. Commit the filled profile under `environments/`, with groups and role mailboxes only (P-02).
- B. Commit the profile under `environments/`, but each real identifier field holds a named reference. A person supplies the values at deploy time from a store outside the repository. The check validates the references.
- C. Keep filled profiles entirely outside the repository.

**Recommended default:** A, with B as the fallback.

**Status:** Decided 2026-12-01: **option B** (decision D-04). A named reference for every real identifier (tenant, subscriptions, access groups, alert recipients, deploying identities); values supplied at deploy time from a store outside the repository; no real identifier or mailbox address committed; the check validates the references. Owner: product owner (as security lead and compliance owner).

## 5. Network isolation in the UST simulation environments (Q5)

**Question:** Do the UST internal simulation environments and the mock hub need private routes wherever the platform offers them, or may they use service-restricted routes to keep cost down?

**Why it matters:** Private routes usually need a higher tier and extra resources, in four places, which moves the three-year cost (FR-024). It also decides whether the code path tested in UST is the one a client gets (NFR-ARC-10). Spec reference: FR-013; Story 3 scenario 5.

**Options:**
- A. Same private posture in every profile.
- B. A profile setting. Each environment declares its network posture (private, or service-restricted). The check refuses a *client* profile that is not private. The UST simulation environments may be service-restricted, with each such route listed in the plan.
- C. Service-restricted only, everywhere, until the client network design (N16) is settled.

**Recommended default:** A, with B as the fallback.

**Status:** Decided 2026-12-01: **option B** (decision D-05). Network posture is a setting on each environment and the mock hub. The check refuses a *client* profile that is not private. UST simulation environments may be service-restricted, each route listed in the plan and the cost of both postures shown in the cost model. Owner: product owner (as security lead and cost owner).

## Also decided at the G2 review

- **A-05** (mock package and the authority matrix): confirmed as decision D-06. The mock hub may be deployed only to the UST internal simulation environments; the check refuses a *client* profile that names a mock hub.
- **FR-008 Production rule**: recorded as decision D-07, a product owner decision under baseline manifest decision 6.

## Decided at the second G2 review (`review/spec-feedback-2.md`, 2026-12-01)

Owner for each: the product owner, who also holds the security lead and UST platform owner roles under WVR-001.

- **Log stores (D-08)**: one log store per environment, in that environment's own subscription, and one for the mock hub. None is shared. FR-009 is unchanged.
- **Just-in-time elevation (D-09)**: a person in the tenant makes the eligible, time-limited assignments to the named groups; the hosting description does not. Listed for the product owner at the next replanning (P-06). F-008 carries CON-14 only.
- **Mock key grant (D-10)**: the mock hub's deploying identity grants each environment's components read access to the mock key, taking their managed identities from the profile.
- **Security-event destination and mail domains (D-11)**: the destination of a *client* profile is a named-reference field; a value shaped like a mail domain is refused.
