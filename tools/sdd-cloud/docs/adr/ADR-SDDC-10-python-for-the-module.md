# ADR-SDDC-10 — The module is written in Python

- **Status:** Proposed, 8 Dec 2026. Not yet accepted; the product owner signs it (spec Q9).
- **Plan decision:** D10
- **Requirements driving it:** NFR-12; FR-51
- **Context:** The pair developer must read, explain and change every line (`AGENTS.md`, code readability standard). The SDD driver is a Python `uv` script.
- **Options considered:**
  - **A. Python, standard library first, launched as a `uv` script with pinned inline dependencies, like `tools/sdd.py`.** Pros: the driver's language; the standard library covers files, hashes, archives and subprocesses. Cons: none beyond the pinned Google libraries (ADR-SDDC-05).
  - **B. Go.** Cons: a second language and toolchain for the pair developer.
  - **C. TypeScript.** Pros: the product's language. Cons: the driver it wraps is Python; a second runtime in the cloud layer.
- **Decision:** A.
- **Consequences:** Tests run with `uv run --with pytest pytest`. No new lint tool (plan section 15).
- **Reversal:** A rewrite; the documents and the bucket layout stay valid.
- **Sources:** plan section 18 D10; `tools/sdd.py` (7203d19, `37d439f3c9ca`).
