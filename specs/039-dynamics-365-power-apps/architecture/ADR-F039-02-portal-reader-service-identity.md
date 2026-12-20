# ADR-F039-02 — CON-21 reads the site's table as its own least-privilege service identity

- **Status:** proposed (accepted only by the architect at G3; the permission is approved by the security lead before sandbox)
- **Requirements driving it:** FR-007, FR-008, FR-009, FR-018; SIM 3.2 (CON-21 acts as the service), SIM-CON-06; NFR-SEC-A11 and D19; MS-05, MS-35; constitution P6
- **Context:** no user is present when submissions are read (a background-service run or a test), so CON-21 acts as the service (SIM 3.2). A Power Pages site offers two ways to reach its data:
  - the site's own Web API (`/_api/…`), which acts as a portal user with table permissions;
  - the Dataverse Web API of the site's environment, which acts as an application user with a security role.

  FR-007 asks for the least permission that does the job, recorded in the connector specification and listed in the connector inventory (D19, by the catalogue owner).
- **Options considered:**
  1. **An application user (client credentials) with a custom security role granting Read at Organisation level on the one submission table, and nothing else.**
     - Pros: least privilege; no portal user to manage; the standard back-end pattern.
     - Cons: a person creates the role in sandbox.
  2. **The site's `/_api` as a portal service account.**
     - Cons: a portal identity with a password or token outside Entra's service-principal controls (MS-05); intended for pages.
  3. **Reuse another connector's identity (CON-01 or CON-22).**
     - Cons: wider rights; forbidden by SIM-CON-06 ("its permission is in the connector's specification").
- **Decision:** option 1.
  - **Simulated mode**: the identity mock gains client `srih-sim-portal-reader` (the CON-22 `messagingClient` mechanism, CR-F039-02) with the portal audience and no role. The portal site mock accepts that client's app token only (PRT-01).
  - **Sandbox**: a person creates the application user and role [Confirm role and privilege names] and sets `CON21_TOKEN_URL`, `CON21_CLIENT_ID` and `CON21_CREDENTIAL_NAME`. The credential is read by name from the key vault (`SecretStore`), never from code.
  - This is the one service identity SIM 3.2 lists for CON-21. No other is added.
- **Consequences:**
  - **Security**: read-only on one table, so the identity can neither write to the site nor reply to a submitter (FR-007).
  - **Data**: the hub keeps only the handed-on identifiers (FR-008, FR-018).
  - **Cost**: none in simulated mode. Sandbox needs a Power Pages environment (LIC-013, cost owner).
  - **Support**: the catalogue owner lists the identity in the connector inventory (D19).
- **Reversal:** remove the identity-mock client and CON-21 (revert the merge). In sandbox, a person deletes the application user.
- **Sources:** SIM v1.5 §3.2 and §5.17 (`8c40d051c99b`); NFR v1.5 (`aa7beebf95af`); `m365-power-platform-guardrails.md` MS-05, MS-35 (`8e4df2fc3e55`); ADR-F040-04 (pattern).
