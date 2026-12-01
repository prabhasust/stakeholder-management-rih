// NFR-002, FR-032 (threat T-25): the local certificate is made once, reused, and kept under .local/.
import { mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

describe("local certificate script", () => {
  it("creates a certificate and key under .local/tls on first run and nothing outside .local", () => {
    const base = mkdtempSync(join(tmpdir(), "srih-cert-"));
    const files = createLocalCertificate(base);
    expect(files.certificatePath).toBe(join(base, ".local", "tls", "cert.pem"));
    expect(statSync(files.certificatePath).size).toBeGreaterThan(0);
    expect(statSync(files.keyPath).size).toBeGreaterThan(0);
    expect(readdirSync(base)).toEqual([".local"]);
    expect(readdirSync(join(base, ".local"))).toEqual(["tls"]);
    expect(readdirSync(join(base, ".local", "tls")).sort()).toEqual(["cert.pem", "key.pem"]);
  }, 30_000);

  it("reuses the certificate and key on the second run", () => {
    const base = mkdtempSync(join(tmpdir(), "srih-cert-"));
    const first = createLocalCertificate(base);
    const firstTime = statSync(first.certificatePath).mtimeMs;
    const second = createLocalCertificate(base);
    expect(second).toEqual(first);
    expect(statSync(second.certificatePath).mtimeMs).toBe(firstTime);
  }, 30_000);

  it("makes a new certificate when the existing one is close to its expiry", () => {
    const base = mkdtempSync(join(tmpdir(), "srih-cert-"));
    // One day of life is inside the renewal window, so the second call must replace it.
    const first = createLocalCertificate(base, { validDays: 1 });
    const before = readFileSync(first.certificatePath, "utf8");
    const second = createLocalCertificate(base);
    expect(readFileSync(second.certificatePath, "utf8")).not.toBe(before);
    // The renewed certificate lasts long enough to be reused.
    const third = createLocalCertificate(base);
    expect(readFileSync(third.certificatePath, "utf8")).toBe(readFileSync(second.certificatePath, "utf8"));
  }, 30_000);

  it("replaces an existing certificate that cannot be read", () => {
    const base = mkdtempSync(join(tmpdir(), "srih-cert-"));
    const { certificatePath } = createLocalCertificate(base);
    writeFileSync(certificatePath, "not a certificate");
    const renewed = createLocalCertificate(base);
    expect(readFileSync(renewed.certificatePath, "utf8")).toContain("BEGIN CERTIFICATE");
  }, 30_000);

  it("gives a plain message when the certificate cannot be written", () => {
    const base = mkdtempSync(join(tmpdir(), "srih-cert-"));
    writeFileSync(join(base, ".local"), "a file where the folder should be");
    expect(() => createLocalCertificate(base)).toThrow(/Could not create the local certificate/);
  }, 30_000);

  it("keeps the key readable by its owner only", () => {
    const base = mkdtempSync(join(tmpdir(), "srih-cert-"));
    const { keyPath } = createLocalCertificate(base);
    expect(statSync(keyPath).mode & 0o077).toBe(0);
  }, 30_000);
});
