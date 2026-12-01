# ADR-003 — Approved Build-Time Synthetic Writing Process

- **Status:** approved for build under waiver WVR-001
- **Requirements driving it:** FR-023, SYN-GEN-01 to SYN-GEN-07
- **Context:** Synthetic content is created by build tooling and stored as static repository assets. The process must keep real organisation facts traceable and prevent client information or outside-AI processing from entering the hub.
- **Outside-AI disclosure:** The build's approved coding agent is an outside AI service and is not hosted in Australia. Its prompts carry real organisation names. It receives no client information, and its public-fact inputs are restricted to records in the world-facts file.
- **Options considered:**
  1. Write generated content once at build time with the approved coding agent, commit static files, then require named-person review.
  2. Call an AI service at mock or product runtime.
  3. Use a separate hosted AI vendor model.
- **Decision:** Use option 1 only. Product owner approval, holding the security lead role under waiver WVR-001, authorises the outside coding agent for this build only to write invented synthetic content at build time. Runtime calls remain absent. The coding agent writes static synthetic content once at build time; a named person reviews and approves the resulting pack before use. Prompt content is limited to public facts in the world-facts file and real organisation names, with no client information.
- **Approval condition:** Before any client sees the content, the product owner must record the client's approval of this process and the nominated Evoenergy or other named reviewer must sign off. F-036 is the gate that checks both records.
- **Controls:** The prompt set excludes real people and client style samples. Source facts, model settings, safety decisions, outputs and hand-edits remain in the FR-023 audit trail. Showcase use remains blocked until named-reviewer sign-off is recorded in governance approvals.
- **Consequences:** Outside-AI use is explicit and isolated from Australia-hosted hub processing. Static files may enter the repository and mocks only after review. Any future runtime or additional model/tool use requires a new ADR and approval.
- **Reversal:** Remove the outside-AI writing step and use manually approved pre-generation content, preserving static pack and seed boundaries.
- **Sources:** FR-023 @ F-003 spec; SYN-GEN-01 to SYN-GEN-07 @ Synthetic Data Specification v1.3; plan feedback 1 @ 2026-12-01; plan feedback 2 @ 2026-12-01
