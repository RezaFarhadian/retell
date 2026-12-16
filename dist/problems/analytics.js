"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildCallMetrics = buildCallMetrics;
exports.averageFirstAssistantLatency = averageFirstAssistantLatency;
function buildCallMetrics(events) {
    const byCall = new Map();
    for (const event of events) {
        const list = byCall.get(event.callId) ?? [];
        list.push(event);
        byCall.set(event.callId, list);
    }
    const metrics = [];
    for (const [callId, items] of byCall.entries()) {
        const sorted = [...items].sort((a, b) => a.atMs - b.atMs);
        const started = sorted.find((e) => e.type === 'started');
        const connected = sorted.find((e) => e.type === 'connected');
        const firstAssistant = sorted.find((e) => e.type === 'assistant_said');
        const ended = [...sorted].reverse().find((e) => e.type === 'ended') ?? sorted[sorted.length - 1];
        const connectLatencyMs = started && connected ? connected.atMs - started.atMs : null;
        const firstAssistantLatencyMs = connected && firstAssistant ? firstAssistant.atMs - connected.atMs : null;
        const durationMs = started && ended ? Math.max(0, ended.atMs - started.atMs) : 0;
        const userTurns = sorted.filter((e) => e.type === 'human_said').length;
        const assistantTurns = sorted.filter((e) => e.type === 'assistant_said').length;
        const engagementScore = Math.min(1, Number(((userTurns + assistantTurns) / 10).toFixed(2)));
        metrics.push({ callId, connectLatencyMs, firstAssistantLatencyMs, durationMs, engagementScore });
    }
    return metrics.sort((a, b) => a.callId.localeCompare(b.callId));
}
function averageFirstAssistantLatency(metrics) {
    const values = metrics.map((m) => m.firstAssistantLatencyMs).filter((x) => typeof x === 'number');
    if (!values.length)
        return null;
    return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}
