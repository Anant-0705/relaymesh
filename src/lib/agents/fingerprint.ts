import crypto from "node:crypto";

/**
 * Generates a deterministic SHA-256 deduplication fingerprint from normalized error lines
 * and affected file paths so alert storms collapse cleanly into a single incident key.
 */
export function computeIncidentFingerprint(detectedFiles: string[], sanitizedLogs: string): string {
  const normalizedErrors = sanitizedLogs
    .split(/\r?\n/)
    .filter((l) => /\b(ERROR|FATAL|EXCEPTION|PANIC|CRITICAL)\b/i.test(l))
    .map((l) =>
      l
        .replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, "<TS>")
        .replace(/\b[0-9a-f]{7,40}\b/gi, "<HEX>")
        .replace(/\b\d+ms\b/g, "<MS>")
        .trim()
    )
    .slice(0, 5)
    .join("|");

  const basis = `${detectedFiles.slice().sort().join(",")}::${normalizedErrors}`;
  const hash = crypto.createHash("sha256").update(basis).digest("hex").slice(0, 12);
  return `inc_${hash}`;
}
