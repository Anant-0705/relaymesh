"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Copy, Download, ShieldAlert, ShieldCheck, XCircle } from "lucide-react";
import type { VerificationOutput } from "@/lib/agents/schemas";

function statusPill(status: "PASS" | "WARN" | "FAIL") {
  if (status === "PASS") return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
  if (status === "WARN") return "bg-amber-500/15 text-amber-300 border-amber-500/30";
  return "bg-rose-500/15 text-rose-300 border-rose-500/30";
}

interface PolicyAuditCardProps {
  verification: VerificationOutput;
  approvalState: "pending" | "approved" | "rejected";
  approvalTime: string | null;
  postmortem: string;
  copied: boolean;
  onApprove: () => void;
  onReject: () => void;
  onCopyPostmortem: () => void;
  onDownloadPostmortem: () => void;
}

export function PolicyAuditCard({
  verification,
  approvalState,
  approvalTime,
  postmortem,
  copied,
  onApprove,
  onReject,
  onCopyPostmortem,
  onDownloadPostmortem,
}: PolicyAuditCardProps) {
  return (
    <div className="rounded-lg border border-slate-800 bg-[#0F141E] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
          {verification.verdict === "BLOCKED" ? (
            <ShieldAlert className="w-4 h-4 text-rose-400" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          )}
          Policy Critic & Human-in-the-Loop Gate
        </h3>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-slate-300">Safety: {verification.safetyScore}/100</span>
          <span
            className={`font-mono text-xs px-2.5 py-0.5 rounded border ${
              verification.verdict === "BLOCKED"
                ? "bg-rose-500/15 text-rose-300 border-rose-500/40"
                : verification.verdict === "HUMAN_APPROVAL_REQUIRED"
                  ? "bg-amber-500/15 text-amber-300 border-amber-500/40"
                  : "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
            }`}
          >
            {verification.verdict}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        {verification.policyChecks.map((check, i) => (
          <div
            key={i}
            className="rounded-md bg-[#090C12] border border-slate-800 px-3 py-2 flex items-start justify-between gap-3 text-xs"
          >
            <div>
              <div className="font-medium text-slate-200">{check.rule}</div>
              <div className="text-slate-400 mt-0.5">{check.detail}</div>
            </div>
            <span className={`font-mono text-[10px] px-2 py-0.5 rounded border shrink-0 ${statusPill(check.status)}`}>
              {check.status}
            </span>
          </div>
        ))}
      </div>

      <p className="text-xs text-slate-300 border-l-2 border-sky-500 pl-3">{verification.reviewerRationale}</p>

      <div className="border-t border-slate-800 pt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {verification.verdict !== "BLOCKED" && approvalState === "pending" && (
            <>
              <button
                type="button"
                onClick={onApprove}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs px-3.5 py-2 transition-all"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Approve Patch & Seal Audit
              </button>
              <button
                type="button"
                onClick={onReject}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 hover:border-rose-500/60 text-slate-300 hover:text-rose-200 text-xs px-3.5 py-2 transition-all"
              >
                <XCircle className="w-3.5 h-3.5" />
                Reject & Escalate
              </button>
            </>
          )}
          {approvalState === "approved" && (
            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              APPROVED BY OPERATOR AT {approvalTime}
            </span>
          )}
          {approvalState === "rejected" && (
            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-rose-300">
              <AlertTriangle className="w-4 h-4" />
              REJECTED & ESCALATED AT {approvalTime}
            </span>
          )}
        </div>

        {postmortem && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCopyPostmortem}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 hover:border-slate-500 text-slate-200 text-xs px-3 py-2 transition-all"
            >
              <Copy className="w-3.5 h-3.5" />
              {copied ? "Copied MD" : "Copy Postmortem"}
            </button>
            <button
              type="button"
              onClick={onDownloadPostmortem}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 hover:border-slate-500 text-slate-200 text-xs px-3 py-2 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              Export .md
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
