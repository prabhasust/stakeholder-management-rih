// Runs once before any test file. Test files run in parallel workers, and each of them that serves HTTPS needs the
// local certificate. Made here, once, they all find it ready, instead of racing to write the same two files.
import { createLocalCertificate } from "../../scripts/create-local-certificate";

export default function setup(): void {
  createLocalCertificate();
}
