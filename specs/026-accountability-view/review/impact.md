# Impact of plan feedback #1 (F-026, G3)

Spec is unchanged. `spec.md` FR-009 and Story 3 sc. 3 already require that the n shown equals the rows opened; the plan now meets it.

| Downstream artifact | Effect |
|---|---|
| `tasks.md` (not yet written) | Write the tests of TS-09 (n equals rows under every `status`) and TS-25 (cursor, unknown or oversized parameter) before the door code. Add `package.json` to the tasks that add the perf script and extend `generate:api-types`. |
| Answer key (FR-019, generated at implement) | Board views under `due-soon`, `all` and `closed` must list each column's `total` and the paired `arrange=column&column=<c>` rows, which must be equal. |
| Gate hashes | A person re-approves G3 on this revision. The `Sources used` hashes in the plan documents cite inputs, not the files edited here, so they are unchanged. |

Reviewer notes: item 5 (access log of up to 1,000 rows per table) is left as disclosed, for the product owner as security lead at the code gate. The pack version 2.17.0 is provisional; F-025 and F-027 also plan it.
