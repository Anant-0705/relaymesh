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
    <div className="relative group">
      <button
        type="button"
        onClick={handleCopy}
        className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900/90 px-2 py-1 text-[11px] font-mono text-slate-300 hover:border-slate-500 transition-colors"
      >
        {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
        {copied ? "Copied" : "Copy Diff"}
      </button>
      <pre className="rounded-md border border-slate-800 bg-[#090C12] p-3.5 pr-24 overflow-x-auto text-xs leading-relaxed">
        {diff.split("\n").map((line, i) => {
          const cls =
            line.startsWith("+") && !line.startsWith("+++")
              ? "text-emerald-300 bg-emerald-500/10 block -mx-3.5 px-3.5"
              : line.startsWith("-") && !line.startsWith("---")
                ? "text-rose-300 bg-rose-500/10 block -mx-3.5 px-3.5"
                : line.startsWith("@@")
                  ? "text-sky-400 block"
                  : "text-slate-300 block";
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
