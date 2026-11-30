<!-- status: draft | owner: product-owner | prepared: 30 Nov 2026 -->
# Business intent — Stakeholder Relationship Intelligence Hub (SRIH)

Prepared from the product owner's own statement of what the product is for. It becomes a baseline
input when the product owner applies it (`apply-solo-operator.py`), which lists it in the manifest
and binds it into the G0 approval. Requirement IDs here use the prefix `BI-`.

## 1. Why the product exists
| ID | Intent |
|---|---|
| BI-01 | Give a regulated utility one trusted record of its stakeholders: who they are, what was said, what was promised and what is at risk. |
| BI-02 | SRIH is a client-neutral UST product. The first client is an electricity distributor in the ACT. Client specifics are settings, not code. |
| BI-03 | Success for the pilot is defined in the Functional Specification, section 11. |

## 2. What it is built from
| ID | Intent |
|---|---|
| BI-04 | A custom React and TypeScript web app, styled like a CRM, with light social features (activity feed, follow, mention). |
| BI-05 | A backend that mixes Microsoft 365 services, cloud services, custom backend services, hosted SaaS products, enterprise data warehouses, databases and reporting tools. |
| BI-06 | Most connectors are for Microsoft tools: Outlook, Teams, SharePoint, OneNote, Azure integration services, Dynamics 365 and the Power Platform (Power BI, Power Apps, Power Automate, Power Pages, Copilot Studio). The product may also connect to a user's local AI tools (Copilot or custom agents). |
| BI-07 | The web app reaches backends by direct API call where the plan allows it, and otherwise through connectors. |
| BI-08 | A real connector is built for every backend, used both for integration simulation and testing and for live integration. For development and integration testing of the MVP and pilot, a mock service stands in for each backend, Microsoft 365 included. |
| BI-09 | Hosted on Azure. Identity is Microsoft Entra ID; roles are managed through the client's licensed Microsoft 365 (E5 or E7) products. |
| BI-21 | An administrator can see every connector on one screen, the integration console: its mode (simulated, sandbox or live), whether its mock or backend is reachable, and its last call. In simulated mode the administrator can run a sample call. It changes no setting and can never switch a connector to live. |

## 3. How it must be built
| ID | Intent |
|---|---|
| BI-10 | Under architectural governance: architecture, coding and security best practice, security guardrails, performance benchmarks, and cost guards for build and run cost. |
| BI-11 | With the architecture artefacts kept current: enterprise architecture documents, conceptual architecture diagrams, sequence diagrams and security reviews. |
| BI-12 | The code is developed in a pair with a human developer. It must be readable and simple to understand, with comments where they are needed. This comes before cleverness or brevity. |

## 4. Limits set by the first client
| ID | Limit |
|---|---|
| BI-13 | All data, including AI processing, stays in Australia. |
| BI-14 | Use the Microsoft licences the client already holds. |
| BI-15 | Records live in Dataverse; documents live in SharePoint. |
| BI-16 | AI uses only what each person is allowed to see, and links to its sources. |
| BI-17 | The same access rules apply across the app, documents, reports and AI. |
| BI-18 | A person approves before anything is used. |
| BI-19 | The system sends nothing outside the business on its own. |
| BI-20 | Out of scope: the customer CRM, media tools and external portals. |
