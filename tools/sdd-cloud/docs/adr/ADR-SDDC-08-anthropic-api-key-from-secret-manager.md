# ADR-SDDC-08 — The Claude credential is an Anthropic API key from Secret Manager

- **Status:** Accepted, 8 Dec 2026, by Prabha Periasamy, product owner: "I sign ADR-SDDC-01 to 15" (typed in the sdd-cloud review session and relayed to this session). The signature covers this record as it stood at commit `1715b684`. The owner chose option A for spec Q2 on 8 Dec 2026.
- **Plan decision:** D8
- **Requirements driving it:** FR-04; US-11; NFR-03
- **Context:** Claude Code in each job needs a credential. No secret may be in the image, the repository, Terraform state or a log. Usage limits on the subscription have already paused builds (`resume-1601.sh`, 4 Dec).
- **Options considered:**
  - **A. An Anthropic API key (`ANTHROPIC_API_KEY`) from the owner's account, read from Secret Manager at run time.** Pros: separate from the subscription's usage limits; billed per use. Cons: a secret to keep and rotate.
  - **B. A subscription token from `claude setup-token` (`CLAUDE_CODE_OAUTH_TOKEN`).** Cons: shares the plan's usage limits with the laptop.
  - **C. Claude on Vertex AI through the job's service account.** Pros: no secret. Cons: Google billing, Claude must be enabled in the project, and per-model availability in Sydney was not checked.
- **Decision:** A. B and C stay available behind `auth_mode`.
- **Consequences:** Terraform creates the secret without a version; the owner adds the value with `gcloud secrets versions add sdd-claude-api-key --data-file=-`, reading from standard input. The job sets only this credential and removes the others first, because a key present in the environment is used in `-p` mode whenever present (**Source:** Claude Code authentication page). The job removes the key's value from every log and file it uploads, and runs gitleaks before upload (FR-34).
- **Reversal:** Set `auth_mode` to `oauth_token` or `vertex` and apply.
- **Sources:** spec Q2, FR-04, FR-34; plan section 7.3; https://code.claude.com/docs/en/authentication.md and https://code.claude.com/docs/en/env-vars.md (read 8 Dec 2026).
