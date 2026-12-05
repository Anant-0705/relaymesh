# Deterministic Policy Engine Rules

Every synthesized remediation patch is evaluated deterministically before presentation:

| Rule | Trigger | Action |
| :--- | :--- | :--- |
| **No Destructive Mutations** | `DROP TABLE`, `DELETE FROM`, `TRUNCATE`, `rm -rf`, `--force` | `FAIL` → Forces `BLOCKED` |
| **Zero Hardcoded Secrets** | Any DLP secret signature inside generated diff | `FAIL` → Forces `BLOCKED` |
| **Minimal Blast-Radius Diff** | More than 80 changed lines in unified diff | `WARN` → Flags for careful review |
| **Rollback Presence** | Missing or empty rollback command | `WARN` → Flags operator |
| **Severity Approval Gate** | `SEV-1` or `SEV-2` incident | `WARN` → Enforces `HUMAN_APPROVAL_REQUIRED` |
