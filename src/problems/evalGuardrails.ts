export type GuardrailRule = {
  name: string;
  requiredPhrases?: string[];
  bannedPhrases?: string[];
  maxWords?: number;
};

export type GuardrailResult = {
  score: number;
  passed: boolean;
  failures: string[];
};

export function evaluateGuardrails(output: string, rules: readonly GuardrailRule[]): GuardrailResult {
  const text = output.toLowerCase();
  const wordCount = output.split(/\s+/).filter(Boolean).length;
  const failures: string[] = [];
  let score = 1;

  for (const rule of rules) {
    const required = rule.requiredPhrases ?? [];
    for (const phrase of required) {
      if (!text.includes(phrase.toLowerCase())) {
        failures.push(`${rule.name}: missing required phrase "${phrase}"`);
        score -= 0.2;
      }
    }

    const banned = rule.bannedPhrases ?? [];
    for (const phrase of banned) {
      if (text.includes(phrase.toLowerCase())) {
        failures.push(`${rule.name}: contains banned phrase "${phrase}"`);
        score -= 0.35;
      }
    }

    if (typeof rule.maxWords === 'number' && wordCount > rule.maxWords) {
      failures.push(`${rule.name}: exceeds max words (${wordCount} > ${rule.maxWords})`);
      score -= 0.15;
    }
  }

  return { score: Math.max(0, Number(score.toFixed(2))), passed: failures.length === 0, failures };
}

export function guardrailSummary(result: GuardrailResult): string {
  if (result.passed) return `pass:${result.score.toFixed(2)}`;
  return `fail:${result.score.toFixed(2)}:${result.failures.join(' | ')}`;
}
