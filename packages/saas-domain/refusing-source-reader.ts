// The product's source reader in this build (DEC-F041-05): no feature supplies records to send yet, so every read
// finds nothing and no send can start. A seed-backed reader exists for tests only, under tests/.
import type { SourceRecordReader } from "./ports";

export function createRefusingSourceReader(): SourceRecordReader {
  return {
    async read() {
      return "not_found";
    },
  };
}
