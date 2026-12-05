# RelayMesh HTTP & SSE API Reference

## `GET /api/health`
Returns service liveness, active Gemini model ID, and configuration status.

## `GET /api/scenarios`
Returns the built-in production incident presets for one-click testing and demos.

## `POST /api/orchestrate`
Accepts `{ "logs": string, "githubUrl"?: string }` and returns a `text/event-stream` emitting JSON events:
- `init` — `runId`, `startedAt`, deterministic `signals`, and optional `github` commits/PR context.
- `agent_start` — `agentId`, `agentName`, `role`, `toolsUsed`.
- `agent_complete` — `agentId`, `latencyMs`, `model`, structured `output`.
- `agent_error` — error detail if a stage fails.
- `complete` — `runId`, `totalLatencyMs`, `postmortemMarkdown`.
