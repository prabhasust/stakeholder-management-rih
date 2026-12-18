// The dependency-cruiser rule of T-PACK-04 (F-045, FR-018, SYN-KEY-04). It is held here, in a test fixture, because
// `.dependency-cruiser.cjs` is a human-owned file; a person may add the same rule there later.
//
// The policy watch answer key is for tests only: nothing in a mock, a connector, a service or the web app may import it. The key is
// `data/synthetic/policy-watch-answer-key.ts` and the file it writes, so the words "answer-key" in the path are what the rule looks for.

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "policy-watch-answer-key-is-never-imported-by-product-or-mock-code",
      comment: "The answer key is read by tests only. A mock or connector that read it would pass its own tests without proving anything.",
      severity: "error",
      from: { path: "^(mocks|connectors|services|apps)/" },
      to: { path: "policy-watch-answer-key" },
    },
  ],
};
