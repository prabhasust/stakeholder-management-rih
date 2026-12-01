# F-003 Connector Seed Specification

F-003 supplies data only to existing catalogue connectors. It does not implement or certify a connector and adds no live mode.

| SYS | CON | Seed purpose | Data classes | D11 status |
|---|---|---|---|---|
| SYS-001 | CON-01 | Users, groups and membership cases | general-personal | Existing catalogue connector; seed mapping at G3 |
| SYS-002 | CON-02 | Mailbox messages and attachments | general, general-personal, sensitive | Existing mock; seed mapping at G3 |
| SYS-021 | CON-03 | Meetings and attendees | general, general-personal | Existing mock; seed mapping at G3 |
| SYS-003 | CON-04 | Notifications, meetings and transcripts | general | Existing mock; seed mapping at G3 |
| SYS-004 | CON-05 | Files, folders and sensitivity metadata | general, sensitive, restricted | Existing mock; seed mapping at G3 |
| SYS-005 | CON-06 | Notebook pages | general, sensitive, opinion | Existing mock; seed mapping at G3 |
| SYS-022 | CON-07 | Workbooks and tables | general, general-personal | Existing mock; seed mapping at G3 |
| SYS-006 | CON-08 | Hub records and access metadata | general, general-personal, opinion, sensitive, restricted, security | Existing mock; seed mapping at G3 |
| SYS-007 | CON-09 | Flow-run cases and scripted events | general | Existing mock; seed mapping at G3 |
| SYS-008 | CON-10 | Report rows and viewer rules | general, sensitive | Existing mock; seed mapping at G3 |
| SYS-009 | CON-11 | Questions, expected answers and sources | general, general-personal, sensitive, restricted | Existing mock; seed mapping at G3 |
| SYS-010 | CON-12 | Audit events and label cases | security | Existing mock; seed mapping at G3 |
| SYS-013 | CON-15 | Public contacts and policy items | public | Existing mock; seed mapping at G3 |
| SYS-023 | CON-16 | Consultations and submissions | public | Existing mock; seed mapping at G3 |
| SYS-014 | CON-17 | Project records; product pending | Pending product-owner approval at G3 | No real objects claimed |
| SYS-018 | CON-18 | Named-user questions and write attempts | general, sensitive | Existing mock; seed mapping at G3 |
| SYS-015 | CON-19 | Accounts and contacts | Pending approval at G3 | No real objects claimed |
| SYS-024 | CON-20 | Named-user hub-action calls | Pending approval at G3 | No real objects claimed |
| SYS-019 | CON-21 | Consultation submissions | Pending approval at G3 | No real objects claimed |
| SYS-020 | CON-22 | Event, duplicate and malformed cases | Pending approval at G3 | No real objects claimed |
| SYS-017 | CON-23 | Records and webhook events | Pending approval at G3 | No real product claimed |
| SYS-016 | CON-24 | Scoped warehouse rows and filter plants | Pending approval at G3 | No real objects claimed |
| SYS-025 | CON-25 | Project and site reference rows | Pending approval at G3 | No real objects claimed |
| SYS-026 | CON-26 | Executive report rows | Pending approval at G3 | No real objects claimed |

SYS-011/CON-13 and SYS-012/CON-14 receive scripted events or requests but are exempt from seed files under SYN-SEED-01.

**Certification:** F-003 does not certify or enable live mode. Existing connector certification remains a person-owned gate.
