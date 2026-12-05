export interface SecretPattern {
  name: string;
  regex: RegExp;
}

export const SECRET_PATTERNS: SecretPattern[] = [
  { name: "AWS Key", regex: /AKIA[0-9A-Z]{16}/g },
  { name: "GitHub Token", regex: /(ghp_[a-zA-Z0-9]{20,}|github_pat_[a-zA-Z0-9_]{20,})/g },
  { name: "Google API Key", regex: /AIza[0-9A-Za-z\-_]{35}/g },
  { name: "JWT", regex: /eyJ[A-Za-z0-9\-_]+\.eyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/g },
  { name: "Bearer Token", regex: /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi },
  { name: "DB Password", regex: /(postgres|mysql|mongodb):\/\/[^:\s]+:([^@\s]+)@/gi },
  { name: "Private Key", regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g },
];

export interface RedactionResult {
  sanitized: string;
  redactedCount: number;
  matchedCategories: string[];
}

export function redactSecrets(input: string): RedactionResult {
  let sanitized = input;
  let redactedCount = 0;
  const matchedCategories: string[] = [];

  for (const pat of SECRET_PATTERNS) {
    const matches = sanitized.match(pat.regex);
    if (matches && matches.length > 0) {
      redactedCount += matches.length;
      matchedCategories.push(pat.name);
      const token = `[REDACTED_${pat.name.toUpperCase().replace(/\s+/g, "_")}]`;
      sanitized = sanitized.replace(pat.regex, token);
    }
  }

  return { sanitized, redactedCount, matchedCategories };
}

export function containsSecret(input: string): boolean {
  return SECRET_PATTERNS.some((p) => {
    p.regex.lastIndex = 0;
    return p.regex.test(input);
  });
}
