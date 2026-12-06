"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Copy, Download, ShieldAlert, ShieldCheck, XCircle } from "lucide-react";
import type { VerificationOutput } from "@/lib/agents/schemas";

function statusPill(status: "PASS" | "WARN" | "FAIL") {
  if (status === "PASS") return "bg-emerald-50 text-emerald-800 border-emerald-200";
  if (status === "WARN") return "bg-amber-50 text-amber-800 border-amber-200";
  return "bg-rose-50 text-rose-800 border-rose-200";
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
  const verdictLabel =
    verification.verdict === "BLOCKED"
      ? "Blocked for safety"
      : verification.verdict === "HUMAN_APPROVAL_REQUIRED"
        ? "Needs human approval"
        : "Safe to apply";

  return (
    <div className="rounded-xl border border-[#E4E2DC] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-[#1A1A18] flex items-center gap-2">
          {verification.verdict === "BLOCKED" ? (
            <ShieldAlert className="w-4 h-4 text-rose-700" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
          )}
          Safety Check &amp; Human Approval
        </h3>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-[#5E5D57] tabular-nums">Score: {verification.safetyScore}/100</span>
          <span
            className={`font-mono text-xs px-2.5 py-0.5 rounded-md border ${
              verification.verdict === "BLOCKED"
                ? "bg-rose-50 text-rose-800 border-rose-200"
                : verification.verdict === "HUMAN_APPROVAL_REQUIRED"
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200"
            }`}
          >
            {verdictLabel}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        {verification.policyChecks.map((check, i) => (
          <div
            key={i}
            className="rounded-lg bg-[#FAFAF8] border border-[#E4E2DC] px-3.5 py-2.5 flex items-start justify-between gap-3 text-sm"
          >
            <div>
              <div className="font-medium text-[#1A1A18]">{check.rule}</div>
              <div className="text-xs text-[#5E5D57] mt-0.5">{check.detail}</div>
            </div>
            <span className={`font-mono text-[11px] px-2 py-0.5 rounded border shrink-0 ${statusPill(check.status)}`}>
              {check.status}
            </span>
          </div>
        ))}
      </div>

      <p className="text-sm text-[#3F3E39] border-l-2 border-[#1D4ED8] pl-3">{verification.reviewerRationale}</p>

      <div className="border-t border-[#E4E2DC] pt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {verification.verdict !== "BLOCKED" && approvalState === "pending" && (
            <>
              <button
                type="button"
                onClick={onApprove}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white font-medium text-sm px-4 py-2 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                Approve Fix
              </button>
              <button
                type="button"
                onClick={onReject}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D2CA] hover:border-rose-400 text-[#1A1A18] hover:text-rose-700 text-sm px-4 py-2 transition-colors"
              >
                <XCircle className="w-4 h-4" />
                Reject Fix
              </button>
            </>
          )}
          {approvalState === "approved" && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800">
              <CheckCircle2 className="w-4 h-4" />
              Approved by engineer at {approvalTime}
            </span>
          )}
          {approvalState === "rejected" && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-700">
              <AlertTriangle className="w-4 h-4" />
              Rejected &amp; escalated at {approvalTime}
            </span>
          )}
        </div>

        {postmortem && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCopyPostmortem}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D2CA] hover:bg-[#F2F0EA] text-[#1A1A18] text-sm px-3.5 py-2 transition-colors"
            >
              <Copy className="w-4 h-4" />
              {copied ? "Copied report" : "Copy report"}
            </button>
            <button
              type="button"
              onClick={onDownloadPostmortem}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D2CA] hover:bg-[#F2F0EA] text-[#1A1A18] text-sm px-3.5 py-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download .md
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
