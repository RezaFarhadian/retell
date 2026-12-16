export type PromptSection = {
  objective: string;
  audience: string;
  tone: string;
  constraints: string[];
  examples?: string[];
  toolHints?: string[];
};

function normalizeList(items: readonly string[] | undefined): string[] {
  return [...new Set((items ?? []).map((item) => item.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

export function composePrompt(section: PromptSection): string {
  const constraints = normalizeList(section.constraints);
  const examples = normalizeList(section.examples);
  const toolHints = normalizeList(section.toolHints);

  const lines: string[] = [];
  lines.push(`Objective: ${section.objective.trim()}`);
  lines.push(`Audience: ${section.audience.trim()}`);
  lines.push(`Tone: ${section.tone.trim()}`);
  if (constraints.length) lines.push(`Constraints: ${constraints.join(' | ')}`);
  if (toolHints.length) lines.push(`Tooling: ${toolHints.join(' | ')}`);
  if (examples.length) lines.push(`Examples: ${examples.join(' || ')}`);
  return lines.join('\n');
}

export function diffPrompts(before: string, after: string): { added: string[]; removed: string[] } {
  const tokenize = (value: string) => new Set(value.toLowerCase().split(/\s+/).map((x) => x.trim()).filter(Boolean));
  const a = tokenize(before);
  const b = tokenize(after);
  const added = [...b].filter((word) => !a.has(word)).sort();
  const removed = [...a].filter((word) => !b.has(word)).sort();
  return { added, removed };
}

export function scorePromptCoverage(prompt: string, requiredTerms: readonly string[]): number {
  const haystack = prompt.toLowerCase();
  const terms = normalizeList(requiredTerms);
  if (terms.length === 0) return 1;
  const matches = terms.filter((term) => haystack.includes(term.toLowerCase())).length;
  return matches / terms.length;
}
