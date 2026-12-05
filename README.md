# RelayMesh — Multi-Agent Incident & Release Orchestrator

Built by **Team BurgerOS** (Anant Singhal, Aaditya Singhal, Satvik Srivastava — KIET Deemed to be University) for the **Zyrelyx Global AI Hackathon 2026**.

- **Live App (Vercel):** https://relaymesh-zeta.vercel.app/
- **Narrated Demo Video (1080p + ElevenLabs):** https://youtu.be/wtx_a4J1D30
- **Devpost Submission:** https://devpost.com/software/relaymesh-9ko72p

## What It Does
RelayMesh is a production-grade, 4-agent orchestration platform that turns raw production error logs (and optional public GitHub PR/commit context) into a verified remediation patch diff, safe rollback command, deterministic security audit, and exportable Markdown postmortem — streamed in real time over Server-Sent Events (SSE) in ~10 seconds.

## Modular Architecture
- `src/lib/agents/dlp.ts` — Pre-inference deterministic secret redaction (AWS, GitHub, GCP, JWT, Bearer, DB passwords, PEM keys).
- `src/lib/agents/fingerprint.ts` — Timestamp-invariant SHA-256 incident deduplication.
- `src/lib/agents/policy.ts` — Fail-closed deterministic safety rules (no destructive SQL/shell, zero secrets, diff blast-radius cap, rollback check, SEV-1/2 human approval gate).
- `src/lib/agents/audit.ts` — Tamper-evident SHA-256 hash-chained audit records.
- `src/lib/agents/rateLimit.ts` — Sliding-window IP rate limiter for `POST /api/orchestrate`.
- `src/lib/agents/orchestrator.ts` — 4-stage typed DAG (`Intake & Triage` → `Root-Cause Investigator` → `Remediation Architect` → `Policy & Safety Critic`) powered by `gemini-3.5-flash-lite` + Zod.
- `src/components/` — Modular UI (`CommandConsole`, `AgentDagGrid`, `SignalSummaryCard`, `DiffViewer`, `PolicyAuditCard`, `ArchitectureStrip`).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/API.md](docs/API.md), and [docs/POLICY_RULES.md](docs/POLICY_RULES.md).

## Local Setup & Verification
```bash
npm install
cp .env.example .env.local   # Add GEMINI_API_KEY
npm test                     # Runs all 7 deterministic verification suites
npm run build                # Verifies TypeScript + Next.js 16 Turbopack build
npm run dev                  # Starts local server at http://localhost:3000
```

## AI & Open-Source Disclosures
- Inference powered by Google Gemini 3.5 Flash-Lite via `@google/genai`.
- Demo video voiceover powered by ElevenLabs.
- Built with Next.js 16, React 19, TypeScript, Tailwind CSS, Zod, and Lucide icons.
