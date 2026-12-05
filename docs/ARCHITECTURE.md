# RelayMesh Architecture

RelayMesh executes a 4-stage typed Directed Acyclic Graph (DAG) over Server-Sent Events (SSE):

```mermaid
flowchart LR
  A[Raw Logs + Optional GitHub URL] --> B[Pre-Inference DLP & Signal Extractor]
  B --> C[01 Intake & Triage Agent]
  C --> D[02 Root-Cause Investigator]
  D --> E[03 Remediation Architect]
  E --> F[04 Policy & Safety Critic]
  F --> G{Deterministic Gate}
  G -->|PASS| H[Human Approval & Postmortem Export]
  G -->|FAIL| I[BLOCKED + Audit Seal]
```

## Design Principles
- **Zero-Trust Pre-Inference:** Secrets are scrubbed locally before any external model call.
- **Strict Schema Boundaries:** Every inter-agent handoff is validated via Zod (`src/lib/agents/schemas.ts`).
- **Fail-Closed Policy Layer:** Deterministic checks (`src/lib/agents/policy.ts`) override LLM verdicts whenever a hard rule fails.
- **Streaming Observability:** Every agent start/completion event includes millisecond latency and tool telemetry over SSE.
