export type CallEvent = {
  callId: string;
  type: 'started' | 'connected' | 'assistant_said' | 'human_said' | 'ended';
  atMs: number;
};

export type CallMetric = {
  callId: string;
  connectLatencyMs: number | null;
  firstAssistantLatencyMs: number | null;
  durationMs: number;
  engagementScore: number;
};

export function buildCallMetrics(events: readonly CallEvent[]): CallMetric[] {
  const byCall = new Map<string, CallEvent[]>();
  for (const event of events) {
    const list = byCall.get(event.callId) ?? [];
    list.push(event);
    byCall.set(event.callId, list);
  }

  const metrics: CallMetric[] = [];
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

export function averageFirstAssistantLatency(metrics: readonly CallMetric[]): number | null {
  const values = metrics.map((m) => m.firstAssistantLatencyMs).filter((x): x is number => typeof x === 'number');
  if (!values.length) return null;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}
