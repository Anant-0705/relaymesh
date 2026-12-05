# Security Policy

## Pre-Inference DLP Guarantees
RelayMesh runs a deterministic secret-redaction pass (`src/lib/agents/dlp.ts`) **before** any incident log text is forwarded to an LLM provider. Redacted patterns include:
- AWS Access Key IDs (`AKIA...`)
- Bearer tokens & JWTs
- GitHub personal access tokens (`ghp_...`, `github_pat_...`)
- Google API keys (`AIza...`)
- Database connection strings with embedded credentials
- PEM private key blocks

## Deterministic Policy Enforcement
The Policy & Safety Critic (`src/lib/agents/policy.ts`) enforces hard deterministic rules that cannot be overridden by model output. Any detected destructive SQL/shell mutation or secret leak forces a `BLOCKED` verdict.

## Reporting a Vulnerability
Email `anantsinghal2134@gmail.com` with reproduction steps.
