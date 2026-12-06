import { ArchitectureStrip } from "@/components/ArchitectureStrip";
import CommandConsole from "@/components/CommandConsole";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#1A1A18]">
      <header className="border-b border-[#E4E2DC] bg-white/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-md bg-[#1D4ED8] text-white flex items-center justify-center font-mono text-xs font-semibold">
              RM
            </div>
            <span className="font-semibold tracking-tight text-base text-[#1A1A18]">RelayMesh</span>
            <span className="hidden sm:inline-block text-xs text-[#5E5D57] border-l border-[#E4E2DC] pl-3">
              Automatic Bug Finder &amp; Safe Code Fixer
            </span>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              Live AI · 4 Safety Steps
            </span>
            <a
              href="https://github.com/Anant-0705/relaymesh"
              target="_blank"
              rel="noreferrer"
              className="text-[#5E5D57] hover:text-[#1A1A18] font-medium transition-colors"
            >
              GitHub
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-8 space-y-8">
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E4E2DC] pb-6">
          <div className="max-w-2xl space-y-2">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#1A1A18] leading-tight">
              Paste a crash log. Get the exact bug, a code fix, and a safety check in 10 seconds.
            </h1>
            <p className="text-base text-[#5E5D57] leading-relaxed">
              RelayMesh automatically hides leaked passwords first, pinpoints which file broke, writes the smallest safe
              code patch, and double-checks for risky commands before any engineer approves it.
            </p>
          </div>
          <div className="flex items-center gap-6 font-mono text-xs text-[#5E5D57] shrink-0 tabular-nums">
            <div>
              <div className="text-[#1A1A18] font-semibold text-lg">4 Steps</div>
              <div>Live AI helpers</div>
            </div>
            <div className="h-9 w-px bg-[#E4E2DC]" />
            <div>
              <div className="text-[#1A1A18] font-semibold text-lg">~10s</div>
              <div>Full analysis</div>
            </div>
          </div>
        </section>

        <section aria-label="Interactive Crash Analyzer">
          <CommandConsole />
        </section>

        <ArchitectureStrip />
      </main>

      <footer className="border-t border-[#E4E2DC] bg-white py-5 mt-12">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5E5D57]">
          <span>RelayMesh · Built by Team BurgerOS (Anant Singhal, Aaditya Singhal, Satvik Srivastava)</span>
          <span className="font-mono">Next.js 16 · IBM Plex Sans · Gemini 3.5 Flash-Lite · Privacy-First</span>
        </div>
      </footer>
    </div>
  );
}
