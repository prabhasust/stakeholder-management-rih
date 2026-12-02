// Local TLS certificate for the mocks, the backend and the web dev server (NFR-002, FR-032; ADR-002).
// Self-signed and valid for loopback only. It lives under .local/, which git ignores (threat T-25).
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

export interface LocalCertificateFiles {
  certificatePath: string;
  keyPath: string;
}

export interface LocalCertificateOptions {
  /** How long a new certificate lasts. Tests use 1 to prove an old certificate is renewed. */
  validDays?: number;
}

const DEFAULT_VALID_DAYS = 30;
// A certificate with less than this left is replaced, so a test run never meets a certificate that ends mid-run.
const RENEW_WITHIN_SECONDS = 7 * 24 * 60 * 60;

/** True when openssl can read the certificate and it stays valid for the whole renewal window. */
function isCertificateUsable(certificatePath: string): boolean {
  // `-checkend` exits 0 only if the certificate is still valid after that many seconds.
  // An unreadable file also exits non-zero, which means "make a new one".
  const result = spawnSync("openssl", ["x509", "-noout", "-checkend", String(RENEW_WITHIN_SECONDS), "-in", certificatePath], {
    encoding: "utf8",
  });
  return result.status === 0;
}

/** Makes the certificate and key under `<baseFolder>/.local/tls`, or makes new ones when they are missing or close to expiry. */
export function createLocalCertificate(
  baseFolder = process.cwd(),
  options: LocalCertificateOptions = {},
): LocalCertificateFiles {
  const folder = join(baseFolder, ".local", "tls");
  const certificatePath = join(folder, "cert.pem");
  const keyPath = join(folder, "key.pem");
  if (existsSync(certificatePath) && existsSync(keyPath) && isCertificateUsable(certificatePath)) {
    return { certificatePath, keyPath };
  }

  try {
    mkdirSync(folder, { recursive: true });
  } catch {
    throw new Error(`Could not create the local certificate. The folder ${folder} could not be made.`);
  }
  const result = spawnSync(
    "openssl",
    [
      "req", "-x509", "-newkey", "rsa:2048", "-nodes",
      "-keyout", keyPath, "-out", certificatePath,
      "-days", String(options.validDays ?? DEFAULT_VALID_DAYS), "-subj", "/CN=localhost",
      "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1",
    ],
    { encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error("Could not create the local certificate. Check that openssl is installed.");
  }
  chmodSync(keyPath, 0o600);
  return { certificatePath, keyPath };
}

if (process.argv[1]?.endsWith("create-local-certificate.ts")) {
  const files = createLocalCertificate();
  process.stderr.write(`local-certificate: ready ${files.certificatePath}\n`);
}
