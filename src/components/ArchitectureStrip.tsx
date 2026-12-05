import React from "react";

const LAYERS = [
  {
    step: "01",
    title: "Pre-Inference DLP",
    detail: "Scrubs AWS keys, JWTs, Bearer tokens, and DB passwords before any model call.",
  },
  {
    step: "02",
    title: "Typed 4-Agent DAG",
    detail: "Zod-validated handoffs across Triage, Investigator, Remediator, and Policy Critic.",
  },
  {
    step: "03",
    title: "Fail-Closed Policy Gate",
    detail: "Deterministic safety rules block destructive ops and enforce SEV-1/2 human approval.",
  },
  {
    step: "04",
    title: "Audit & Postmortem",
    detail: "Generates copy-ready Markdown postmortems and safe rollback commands in ~10s.",
  },
];

export function ArchitectureStrip() {
  return (
    <section aria-label="Architecture overview" className="border-t border-slate-800/70 pt-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {LAYERS.map((layer) => (
          <div key={layer.step} className="rounded-lg border border-slate-800/90 bg-[#0F141E] p-4">
            <div className="font-mono text-[11px] text-sky-400">{layer.step}</div>
            <h3 className="text-sm font-semibold text-slate-100 mt-1">{layer.title}</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{layer.detail}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
