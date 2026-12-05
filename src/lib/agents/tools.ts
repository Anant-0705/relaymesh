import { MAX_LOG_CHARS } from "./constants";
import { redactSecrets } from "./dlp";
import { evaluateDeterministicPolicies, type DeterministicPolicyResult } from "./policy";
import type { GitHubContext, LogSignals } from "./schemas";

export { evaluateDeterministicPolicies, type DeterministicPolicyResult };

export function extractLogSignals(rawLogs: string): LogSignals {
  const { sanitized, redactedCount } = redactSecrets(rawLogs);

  const lines = sanitized.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const errorCount = lines.filter((l) => /\b(ERROR|FATAL|EXCEPTION|PANIC|CRITICAL|ERR_)\b/i.test(l)).length;
  const http5xxCount = lines.filter((l) => /\b50[0-9]\b/.test(l)).length;

  const fileMatches = new Set<string>();
  const fileRegex = /([a-zA-Z0-9_\-./]+\.(?:ts|tsx|js|jsx|py|go|java|sql|yaml|yml|json))(?::\d+)?/g;
  let m: RegExpExecArray | null;
  while ((m = fileRegex.exec(sanitized)) !== null) {
    if (!m[1].startsWith("node_modules")) {
      fileMatches.add(m[1]);
    }
  }

  return {
    lineCount: lines.length,
    errorCount,
    http5xxCount,
    redactedSecretsCount: redactedCount,
    detectedFiles: Array.from(fileMatches).slice(0, 10),
    sanitizedLogs: sanitized.slice(0, MAX_LOG_CHARS),
  };
}

export async function fetchGitHubContext(url?: string): Promise<GitHubContext | undefined> {
  if (!url || !url.trim()) return undefined;
  const clean = url.trim();
  const prMatch = clean.match(/github\.com\/([^/]+\/[^/]+)\/pull\/(\d+)/i);
  const repoMatch = clean.match(/github\.com\/([^/]+\/[^/#?]+)/i);

  const repo = (prMatch?.[1] || repoMatch?.[1] || "").replace(/\.git$/, "");
  if (!repo) return undefined;

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "RelayMesh-Orchestrator",
  };

  try {
    const commitsRes = await fetch(`https://api.github.com/repos/${repo}/commits?per_page=5`, {
      headers,
      signal: AbortSignal.timeout(5000),
    });

    const recentCommits: GitHubContext["recentCommits"] = [];
    if (commitsRes.ok) {
      const data = (await commitsRes.json()) as Array<{
        sha: string;
        commit: { message: string; author?: { name?: string; date?: string } };
      }>;
      for (const c of data) {
        recentCommits.push({
          sha: c.sha.slice(0, 7),
          message: c.commit.message.split("\n")[0].slice(0, 120),
          author: c.commit.author?.name || "unknown",
          date: c.commit.author?.date || "",
        });
      }
    }

    let prTitle: string | undefined;
    let prFiles: GitHubContext["prFiles"];

    if (prMatch) {
      const prNum = prMatch[2];
      const [prRes, filesRes] = await Promise.all([
        fetch(`https://api.github.com/repos/${repo}/pulls/${prNum}`, { headers, signal: AbortSignal.timeout(5000) }),
        fetch(`https://api.github.com/repos/${repo}/pulls/${prNum}/files?per_page=10`, {
          headers,
          signal: AbortSignal.timeout(5000),
        }),
      ]);
      if (prRes.ok) {
        const prJson = (await prRes.json()) as { title?: string };
        prTitle = prJson.title;
      }
      if (filesRes.ok) {
        const filesJson = (await filesRes.json()) as Array<{
          filename: string;
          status: string;
          additions: number;
          deletions: number;
        }>;
        prFiles = filesJson.map((f) => ({
          filename: f.filename,
          status: f.status,
          additions: f.additions,
          deletions: f.deletions,
        }));
      }
    }

    return { repo, recentCommits, prTitle, prFiles };
  } catch {
    return {
      repo,
      recentCommits: [],
      note: "GitHub API rate-limited or repository is private; continuing with log evidence.",
    };
  }
}
