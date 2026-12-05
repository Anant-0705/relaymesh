import crypto from "node:crypto";

export interface AuditRecord {
  index: number;
  timestamp: string;
  runId: string;
  action: string;
  verdict: string;
  prevHash: string;
  hash: string;
}

export function createAuditRecord(params: {
  index: number;
  runId: string;
  action: string;
  verdict: string;
  prevHash: string;
  timestamp?: string;
}): AuditRecord {
  const timestamp = params.timestamp || new Date().toISOString();
  const payload = `${params.index}|${timestamp}|${params.runId}|${params.action}|${params.verdict}|${params.prevHash}`;
  const hash = crypto.createHash("sha256").update(payload).digest("hex");
  return {
    index: params.index,
    timestamp,
    runId: params.runId,
    action: params.action,
    verdict: params.verdict,
    prevHash: params.prevHash,
    hash,
  };
}

export function verifyAuditChain(records: AuditRecord[]): boolean {
  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    if (i > 0 && r.prevHash !== records[i - 1].hash) return false;
    const expected = createAuditRecord({
      index: r.index,
      runId: r.runId,
      action: r.action,
      verdict: r.verdict,
      prevHash: r.prevHash,
      timestamp: r.timestamp,
    });
    if (expected.hash !== r.hash) return false;
  }
  return true;
}
