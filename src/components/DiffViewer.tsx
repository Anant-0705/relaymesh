"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

interface DiffViewerProps {
  diff: string;
}

export function DiffViewer({ diff }: DiffViewerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(diff);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleCopy}
        className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border border-[#D4D2CA] bg-white px-2.5 py-1 text-xs font-mono text-[#1A1A18] hover:bg-[#F2F0EA] transition-colors"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
        {copied ? "Copied" : "Copy fix"}
      </button>
      <pre className="rounded-lg border border-[#E4E2DC] bg-[#FAFAF8] p-4 pr-24 overflow-x-auto text-xs leading-relaxed">
        {diff.split("\n").map((line, i) => {
          const cls =
            line.startsWith("+") && !line.startsWith("+++")
              ? "text-emerald-900 bg-emerald-100/80 block -mx-4 px-4"
              : line.startsWith("-") && !line.startsWith("---")
                ? "text-rose-900 bg-rose-100/80 block -mx-4 px-4"
                : line.startsWith("@@")
                  ? "text-blue-700 block"
                  : "text-[#3F3E39] block";
          return (
            <span key={i} className={cls}>
              {line || " "}
            </span>
          );
        })}
      </pre>
    </div>
  );
}
