# NFR verification plan (D05): Azure Hosting as Code (F-011)

| NFR ID | Target (from NFR spec v1.5) | How verified | Environment | When | Evidence location | Owner |
|---|---|---|---|---|---|---|
| NFR-ARC-02 | Azure resources in Australian regions only | TS-01, TS-02, TS-03; `check_residency.py`; S-01 what-if locations | Unit; sandbox (person) | Implement (G5); G6 | Test output in G5 pack; S-01 record in G6 pack | Compliance owner |
| NFR-ARC-03 | Only the listed platform; mocks simulation only | TS-41 (no other resource type); TS-22 (no hub for client) | Structural, unit | G5 | G5 pack | Architect |
| NFR-ARC-04 | Each environment has its own Azure resources | TS-11, TS-25; TS-07 (client has four types) | Unit, structural | G5 | G5 pack | Architect |
| NFR-ARC-10 | No client-specific value in custom components; values are configuration | TS-21, TS-24 | Unit | G5 | G5 pack | Architect |
| NFR-ARC-11 | No secret, key or application-only permission in the web app | TS-26 (no secret in any component setting); no web app code changed | Structural | G5 | G5 pack | Security lead |
| NFR-ARC-12 | No copy of business records; temporary data justified | TS-41; plan "Storage inventory" reviewed | Structural; review (architect, because a storage inventory is a statement, not a test) | G3, G5 | Plan; G5 pack | Architect |
| NFR-AVL-04 | RTO four hours | Hosting part: TS-31 (same template in recovery region, with the recovery names; assumes the primary is gone, D-20); restore test S-08 timed by a person | Structural; sandbox | G5; F-036 | G6 pack; F-036 evidence | Platform owner |
| NFR-AVL-12 | Recovery region in Australia | TS-02, TS-03, TS-31; S-08 | Unit, structural, sandbox | G5, G6 | G5, G6 packs | Platform owner |
| NFR-SEC-A05 | Privileged access just-in-time, no standing write | TS-32 (hosting makes no write assignment to a group or person), TS-34 and TS-47 (the deploying identity is a service principal with a conditioned role-assignment right); the eligible assignments are a person's tenant set-up (D-09), reviewed | Structural; review (security lead) | G5; P-06 at replanning | G5 pack | Security lead |
| NFR-SEC-A06 | Managed identities; secrets only from key vault | TS-04, TS-26, TS-27 | Unit, structural | G5 | G5 pack | Security lead |
| NFR-SEC-A13 | Groups through licensed identity features | TS-32 (groups only, from the profile) | Structural | G5 | G5 pack | Security lead |
| NFR-SEC-D01 | TLS 1.2 or higher; encryption at rest | TS-29; S-02 | Structural; sandbox | G5, G6 | G5, G6 packs | Security lead |
| NFR-SEC-D07 | Synthetic test data | Fixtures review; TS-14 refuses identifier shapes; `example.invalid` only | Unit; review | G5 | G5 pack | QA lead |
| NFR-SEC-D08 | Content security policy served | TS-29 (not removed); S-03 (header present) | Structural; sandbox | G5, G6 | G5, G6 packs | Security lead |
| NFR-SEC-L02 | Logs to the security monitoring tool | TS-39 (destination, retention), TS-32 (`securityReaders`); CON-13 sending is F-008 (the hosting gives only the workspace, D-23) | Structural | G5 | G5 pack | Security lead |
| NFR-SEC-N01 | One published entry point; private routes where offered | TS-28, TS-30, TS-33; S-04 | Structural; sandbox | G5, G6 | G5, G6 packs | Security lead |
| NFR-SEC-N02 | Deny-by-default network rules | TS-30; S-10 | Structural; sandbox | G5, G6 | G5, G6 packs | Security lead |
| NFR-LIC-02, NFR-LIC-03 | Hosting listed with three-year cost | `cost-model.md` reviewed (cost owner; a cost model is a document, so review is the only method) | Review | G3 | G3 approval record | Cost owner |
| NFR-LIC-04 | Monthly budget per environment in AUD, alert at 70% of forecast and at 90% of actual; build or run per line | TS-12, TS-37; S-07; cost model classes | Unit, structural, sandbox | G5, G6 | G5, G6 packs | Cost owner |
| NFR-INT-10 | Mocks never deployed to a client | TS-05, TS-22 | Unit | G5 | G5 pack | Security lead |
| PF-01 (Proposal) | Check under 5 s for 256 KiB | TS-19 | Unit | G5 | G5 pack | Tech lead |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1, 2026-12-01 | `9847645c67e2` |
