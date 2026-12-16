type Equality = (a: unknown, b: unknown) => boolean;

const deepEqual: Equality = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function assert(condition: unknown, message = 'assertion failed'): asserts condition {
  if (!condition) throw new Error(message);
}

function equal<T>(actual: T, expected: T, message = `expected ${String(expected)} but received ${String(actual)}`): void {
  if (actual !== expected) throw new Error(message);
}

function ok(value: unknown, message = 'expected truthy value'): void {
  assert(Boolean(value), message);
}

function deepEqualAssert(actual: unknown, expected: unknown, message = 'values differ'): void {
  if (!deepEqual(actual, expected)) throw new Error(message + `\nactual: ${JSON.stringify(actual)}\nexpected: ${JSON.stringify(expected)}`);
}

import { composePrompt, diffPrompts, scorePromptCoverage } from '../problems/promptComposer';
import { aggregateTurns, talkRatio, wordCount } from '../problems/transcriptAggregator';
import { evaluateGuardrails, guardrailSummary } from '../problems/evalGuardrails';
import { averageFirstAssistantLatency, buildCallMetrics } from '../problems/analytics';
import { reconcileHandoff, isTerminal } from '../problems/handoffReconciler';

const tests: Array<[string, () => void]> = [
  ['composePrompt sorts and de-duplicates sections', () => {
    const prompt = composePrompt({
      objective: 'Assist callers',
      audience: 'support reps',
      tone: 'clear',
      constraints: [' concise ', 'safe', 'concise'],
      examples: ['B', 'A', 'A'],
      toolHints: ['logger', 'api', 'api'],
    });
    ok(prompt.includes('Constraints: concise | safe'));
    ok(prompt.includes('Examples: A || B'));
    ok(prompt.includes('Tooling: api | logger'));
  }],
  ['diffPrompts finds token changes', () => {
    const diff = diffPrompts('hello world', 'hello voice world');
    deepEqualAssert(diff.added, ['voice']);
    deepEqualAssert(diff.removed, []);
  }],
  ['scorePromptCoverage measures term coverage', () => {
    const score = scorePromptCoverage('fast clear prompt for sales calls', ['sales', 'calls', 'summary']);
    equal(score, 2 / 3);
  }],
  ['aggregateTurns merges adjacent same-speaker segments', () => {
    const turns = aggregateTurns([
      { speaker: 'user', text: 'hi', startMs: 0, endMs: 100 },
      { speaker: 'user', text: 'there', startMs: 150, endMs: 260 },
      { speaker: 'agent', text: 'welcome', startMs: 700, endMs: 900 },
    ]);
    equal(turns.length, 2);
    equal(turns[0].text, 'hi there');
    equal(wordCount(turns), 3);
    equal(talkRatio(turns).user, 2 / 3);
  }],
  ['evaluateGuardrails catches missing and banned phrases', () => {
    const result = evaluateGuardrails('We can help today', [
      { name: 'voice', requiredPhrases: ['call'], bannedPhrases: ['never'] },
    ]);
    equal(result.passed, false);
    ok(result.failures.some((x) => x.includes('missing required phrase')));
    ok(guardrailSummary(result).startsWith('fail:'));
  }],
  ['buildCallMetrics computes core latencies', () => {
    const metrics = buildCallMetrics([
      { callId: 'c1', type: 'started', atMs: 0 },
      { callId: 'c1', type: 'connected', atMs: 1200 },
      { callId: 'c1', type: 'assistant_said', atMs: 1600 },
      { callId: 'c1', type: 'human_said', atMs: 2100 },
      { callId: 'c1', type: 'ended', atMs: 5000 },
    ]);
    equal(metrics[0].connectLatencyMs, 1200);
    equal(metrics[0].firstAssistantLatencyMs, 400);
    equal(metrics[0].durationMs, 5000);
    equal(averageFirstAssistantLatency(metrics), 400);
  }],
  ['reconcileHandoff keeps strongest terminal state', () => {
    const resolved = reconcileHandoff([
      { callId: 'c2', state: 'queued', atMs: 0 },
      { callId: 'c2', state: 'connected', atMs: 100 },
      { callId: 'c2', state: 'completed', atMs: 200 },
      { callId: 'c2', state: 'ringing', atMs: 500 },
    ]);
    equal(resolved.state, 'completed');
    equal(isTerminal(resolved.state), true);
  }],
];

let passed = 0;
for (const [name, fn] of tests) {
  try {
    fn();
    passed += 1;
    console.log(`✓ ${name}`);
  } catch (error) {
    console.error(`✗ ${name}`);
    throw error;
  }
}
console.log(`\n${passed}/${tests.length} tests passed`);
