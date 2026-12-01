// A throw-away TLS certificate for the records mock's loopback server (FR-033, NFR-SEC-D01, DEC-F005-11).
// It is made with `openssl` each time the mock starts and lives in a temporary folder for the moment
// it takes to read it. No key or certificate is ever committed, and none is reused.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export interface TlsMaterial {
  keyPem: string;
  certificatePem: string;
}

// The caller connects to 127.0.0.1, so the certificate must name that address.
const OPENSSL_CONFIG = `[req]
distinguished_name = subject
x509_extensions = extensions
prompt = no
[subject]
CN = 127.0.0.1
[extensions]
subjectAltName = IP:127.0.0.1
basicConstraints = critical, CA:TRUE
`;

/** Makes a self-signed certificate and key valid for one day. Throws when `openssl` is not installed. */
export function makeThrowAwayCertificate(): TlsMaterial {
  const folder = mkdtempSync(join(tmpdir(), "srih-records-mock-"));
  const keyFile = join(folder, "key.pem");
  const certificateFile = join(folder, "certificate.pem");
  const configFile = join(folder, "openssl.cnf");
  try {
    writeFileSync(configFile, OPENSSL_CONFIG);
    execFileSync("openssl", [
      "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
      "-config", configFile, "-keyout", keyFile, "-out", certificateFile,
    ], { stdio: "ignore" });
    return { keyPem: readFileSync(keyFile, "utf8"), certificatePem: readFileSync(certificateFile, "utf8") };
  } catch (error) {
    throw new Error(`The records mock needs openssl to make its throw-away certificate: ${(error as Error).message}`);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
