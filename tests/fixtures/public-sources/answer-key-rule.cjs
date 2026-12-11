// The dependency-cruiser rule of T-KEY-03 (F-037, FR-026, SYN-KEY-04). It is held here, in a test fixture, because
// `.dependency-cruiser.cjs` is a human-owned file; a person may add the same rule there later.
//
// The answer key is for tests only: nothing in a mock, a connector, a service or the web app may import it. The key is
// the folder `data/synthetic/answer-key/` and the modules of `data/synthetic/` whose names end `-answer-key`, so the
// word "answer-key" in the path of the imported module is what the rule looks for.

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "answer-key-is-never-imported-by-product-or-mock-code",
      comment: "The answer key is read by tests only. A mock or connector that read it would pass its own tests without proving anything.",
      severity: "error",
      from: { path: "^(mocks|connectors|services|apps)/" },
      to: { path: "answer-key" },
    },
  ],
};
