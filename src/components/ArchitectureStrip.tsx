import React from "react";

const STEPS = [
  {
    step: "Step 1",
    title: "Hide leaked passwords first",
    detail: "Before any AI reads your logs, RelayMesh automatically hides API keys, tokens, and database passwords.",
  },
  {
    step: "Step 2",
    title: "Find the exact broken file",
    detail: "Reads error lines and optional GitHub commits to pinpoint which file and line caused the crash.",
  },
  {
    step: "Step 3",
    title: "Write the smallest safe fix",
    detail: "Generates a clean code patch and a one-line undo command so engineers can recover quickly.",
  },
  {
    step: "Step 4",
    title: "Safety check & human approval",
    detail: "Blocks risky commands like dropping database tables and requires a human click before big changes.",
  },
];

export function ArchitectureStrip() {
  return (
    <section aria-label="How RelayMesh works" className="border-t border-[#E4E2DC] pt-8">
      <h2 className="text-base font-semibold text-[#1A1A18] mb-4">How RelayMesh works in plain English</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {STEPS.map((layer) => (
          <div key={layer.step} className="rounded-xl border border-[#E4E2DC] bg-white p-5">
            <div className="font-mono text-xs text-[#1D4ED8] font-medium">{layer.step}</div>
            <h3 className="text-sm font-semibold text-[#1A1A18] mt-1.5">{layer.title}</h3>
            <p className="text-sm text-[#5E5D57] mt-1.5 leading-relaxed">{layer.detail}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
