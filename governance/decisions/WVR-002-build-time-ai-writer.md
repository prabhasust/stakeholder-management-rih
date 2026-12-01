# Waiver WVR-002 — build-time AI writer for synthetic content

- **Rule being waived:** NFR-AI-01 (AI processing stays in Australia) and the constitution's AI
  principle, for one build-time activity only. NFR-AI-02 (no AI vendor other than Microsoft without
  the client's approval) is waived for the same activity: from 1 December 2026 the coding agent
  is Claude Code, an Anthropic product. The client's approval is required before any client sees
  the content (see the condition below).
- **What is allowed:** the build's approved coding agent writes the invented synthetic content of
  the synthetic data pack (feature F-003, and feature F-048, which builds the Local size of
  the same pack), once per feature, at build time. The result is committed as static
  files. Nothing else is covered: no AI in the hub, no AI in a mock at run time, no client data.
- **Why the rule cannot be met now:** no Australian-hosted writing tool is approved for the build,
  and realistic invented content is needed for development, integration tests and the AI tests.
- **Risk and who carries it:** prompts carry real organisation names and public facts outside
  Australia. They carry no client information and no real person. The product owner carries it.
- **Compensating controls:** prompts are limited to public facts recorded in the world facts file;
  every prompt, model setting, source fact, safety decision, output and hand-edit is kept in the
  audit trail (FR-023 of F-003); a named person reviews and approves the content before it is used.
- **Condition before any client sees the content:** the client's approval of this process is
  recorded, together with the nominated reviewer's sign-off (SYN-SAF-12). Checked at F-036.
- **Expiry and exit plan:** 31 March 2027, or when an Australian-hosted writing tool is approved,
  whichever is first. After that the content is regenerated with the approved tool or kept as is
  only with the client's recorded approval.
- **Approved by:** Prabha Periasamy, product owner, also holding the security lead role under
  waiver WVR-001, 1 December 2026.
