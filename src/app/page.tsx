import CommandConsole from "@/components/CommandConsole";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#090C12] text-slate-100">
      {/* Top Navigation */}
      <header className="border-b border-slate-800/80 bg-[#090C12]/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-[1320px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 rounded bg-sky-500/15 border border-sky-400/50 flex items-center justify-center">
              <div className="w-2 h-2 rounded-sm bg-sky-400" />
            </div>
            <span className="font-semibold tracking-tight text-sm text-slate-100">RelayMesh</span>
            <span className="hidden sm:inline-block text-[11px] font-mono text-slate-500 border-l border-slate-800 pl-3">
              Multi-Agent Incident & Release Orchestrator
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Gemini 3.5 Flash-Lite · 4-Agent DAG
            </span>
            <a
              href="https://github.com/Anant-0705/relaymesh"
              target="_blank"
              rel="noreferrer"
              className="text-slate-400 hover:text-slate-100 font-mono transition-colors"
            >
              GitHub
            </a>
          </div>
        </div>
      </header>

      {/* Hero + Live Product Workbench */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-6 py-8 space-y-8">
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800/70 pb-6">
          <div className="max-w-2xl space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-sky-400">
              Zyrelyx Global AI Hackathon · Team BurgerOS
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50">
              Autonomous incident triage to verified patch diff in one streaming DAG.
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Four specialized agents scrub secrets before inference, correlate stack traces with GitHub commits,
              synthesize minimal unified diffs, and enforce deterministic safety policies before human approval.
            </p>
          </div>
          <div className="flex items-center gap-6 font-mono text-xs text-slate-400 shrink-0">
            <div>
              <div className="text-slate-100 font-semibold text-base">4</div>
              <div className="text-[11px]">Typed Agents</div>
            </div>
            <div className="h-8 w-px bg-slate-800" />
            <div>
              <div className="text-slate-100 font-semibold text-base">SSE</div>
              <div className="text-[11px]">Live Stream</div>
            </div>
            <div className="h-8 w-px bg-slate-800" />
            <div>
              <div className="text-slate-100 font-semibold text-base">0-Trust</div>
              <div className="text-[11px]">Policy Gate</div>
            </div>
          </div>
        </section>

        {/* Live Workbench */}
        <section aria-label="Multi-Agent Command Console">
          <CommandConsole />
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-5 mt-12">
        <div className="max-w-[1320px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>RelayMesh · Built by Team BurgerOS (Anant Singhal, Aaditya Singhal, Satvik Srivastava)</span>
          <span className="font-mono">Next.js 15 · TypeScript · @google/genai · Zod · Deterministic DLP</span>
        </div>
      </footer>
    </div>
  );
}
