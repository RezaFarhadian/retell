"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const deepEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function assert(condition, message = 'assertion failed') {
    if (!condition)
        throw new Error(message);
}
function equal(actual, expected, message = `expected ${String(expected)} but received ${String(actual)}`) {
    if (actual !== expected)
        throw new Error(message);
}
function ok(value, message = 'expected truthy value') {
    assert(Boolean(value), message);
}
function deepEqualAssert(actual, expected, message = 'values differ') {
    if (!deepEqual(actual, expected))
        throw new Error(message + `\nactual: ${JSON.stringify(actual)}\nexpected: ${JSON.stringify(expected)}`);
}
const promptComposer_1 = require("../problems/promptComposer");
const transcriptAggregator_1 = require("../problems/transcriptAggregator");
const evalGuardrails_1 = require("../problems/evalGuardrails");
const analytics_1 = require("../problems/analytics");
const handoffReconciler_1 = require("../problems/handoffReconciler");
const tests = [
    ['composePrompt sorts and de-duplicates sections', () => {
            const prompt = (0, promptComposer_1.composePrompt)({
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
            const diff = (0, promptComposer_1.diffPrompts)('hello world', 'hello voice world');
            deepEqualAssert(diff.added, ['voice']);
            deepEqualAssert(diff.removed, []);
        }],
    ['scorePromptCoverage measures term coverage', () => {
            const score = (0, promptComposer_1.scorePromptCoverage)('fast clear prompt for sales calls', ['sales', 'calls', 'summary']);
            equal(score, 2 / 3);
        }],
    ['aggregateTurns merges adjacent same-speaker segments', () => {
            const turns = (0, transcriptAggregator_1.aggregateTurns)([
                { speaker: 'user', text: 'hi', startMs: 0, endMs: 100 },
                { speaker: 'user', text: 'there', startMs: 150, endMs: 260 },
                { speaker: 'agent', text: 'welcome', startMs: 700, endMs: 900 },
            ]);
            equal(turns.length, 2);
            equal(turns[0].text, 'hi there');
            equal((0, transcriptAggregator_1.wordCount)(turns), 3);
            equal((0, transcriptAggregator_1.talkRatio)(turns).user, 2 / 3);
        }],
    ['evaluateGuardrails catches missing and banned phrases', () => {
            const result = (0, evalGuardrails_1.evaluateGuardrails)('We can help today', [
                { name: 'voice', requiredPhrases: ['call'], bannedPhrases: ['never'] },
            ]);
            equal(result.passed, false);
            ok(result.failures.some((x) => x.includes('missing required phrase')));
            ok((0, evalGuardrails_1.guardrailSummary)(result).startsWith('fail:'));
        }],
    ['buildCallMetrics computes core latencies', () => {
            const metrics = (0, analytics_1.buildCallMetrics)([
                { callId: 'c1', type: 'started', atMs: 0 },
                { callId: 'c1', type: 'connected', atMs: 1200 },
                { callId: 'c1', type: 'assistant_said', atMs: 1600 },
                { callId: 'c1', type: 'human_said', atMs: 2100 },
                { callId: 'c1', type: 'ended', atMs: 5000 },
            ]);
            equal(metrics[0].connectLatencyMs, 1200);
            equal(metrics[0].firstAssistantLatencyMs, 400);
            equal(metrics[0].durationMs, 5000);
            equal((0, analytics_1.averageFirstAssistantLatency)(metrics), 400);
        }],
    ['reconcileHandoff keeps strongest terminal state', () => {
            const resolved = (0, handoffReconciler_1.reconcileHandoff)([
                { callId: 'c2', state: 'queued', atMs: 0 },
                { callId: 'c2', state: 'connected', atMs: 100 },
                { callId: 'c2', state: 'completed', atMs: 200 },
                { callId: 'c2', state: 'ringing', atMs: 500 },
            ]);
            equal(resolved.state, 'completed');
            equal((0, handoffReconciler_1.isTerminal)(resolved.state), true);
        }],
];
let passed = 0;
for (const [name, fn] of tests) {
    try {
        fn();
        passed += 1;
        console.log(`✓ ${name}`);
    }
    catch (error) {
        console.error(`✗ ${name}`);
        throw error;
    }
}
console.log(`\n${passed}/${tests.length} tests passed`);
