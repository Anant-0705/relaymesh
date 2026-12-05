# RelayMesh — Multi-Agent Incident & Release Orchestrator

Built by **Team BurgerOS** (Anant Singhal, Aaditya Singhal, Satvik Srivastava — KIET Deemed to be University) for the **Zyrelyx Global AI Hackathon 2026**.

## What It Does
RelayMesh is a production-grade, 4-agent orchestration platform that turns raw production error logs (and optional public GitHub PR/commit context) into a verified remediation patch diff, safe rollback command, deterministic security audit, and exportable Markdown postmortem — streamed in real time over Server-Sent Events (SSE).

## Architecture (4-Agent Typed DAG)
1. **Pre-Inference Deterministic Tooling (`src/lib/agents/tools.ts`)**
   - Scrubs leaked AWS keys, Bearer tokens, API keys, and DB passwords before any LLM call.
   - Extracts error counts, HTTP 5xx spikes, and file paths.
   - Optionally fetches recent commits & PR file diffs via the GitHub REST API.
2. **Agent 01 — Intake & Triage (`gemini-3.5-flash-lite` + Zod schema)**
   - Assigns severity (`SEV-1`–`SEV-4`), deduplication fingerprint, blast radius, and immediate containment.
3. **Agent 02 — Root-Cause Investigator**
   - Correlates stack traces and commit history to pinpoint exact suspect files, line ranges, and an evidence chain.
4. **Agent 03 — Remediation Architect**
   - Synthesizes a minimal unified `git diff`, safe rollback command, and verification checklist.
5. **Agent 04 — Policy & Safety Critic**
   - Runs hard-enforced deterministic safety checks (no destructive SQL/shell ops, zero hardcoded secrets, minimal diff blast radius, mandatory human approval gate for `SEV-1`/`SEV-2`). The LLM cannot override a deterministic `FAIL`.

## Local Setup & Verification
```bash
npm install
# Add GEMINI_API_KEY=... to .env.local
npm test        # Runs deterministic DLP + policy engine test suite
npm run build   # Verifies TypeScript + Next.js production build
npm run dev     # Starts local server at http://localhost:3000
```

## AI & Open-Source Disclosures
- Inference powered by Google Gemini 2.5 Flash via the official `@google/genai` SDK.
- Built with Next.js 15, React 19, TypeScript, Tailwind CSS, Zod, and Lucide icons.
- AI coding assistance was used during sprint scaffolding and test authoring; all architecture, deterministic policy guardrails, and end-to-end verification were reviewed and validated by Team BurgerOS.
