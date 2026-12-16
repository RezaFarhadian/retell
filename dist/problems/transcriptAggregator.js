"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aggregateTurns = aggregateTurns;
exports.wordCount = wordCount;
exports.talkRatio = talkRatio;
function aggregateTurns(segments) {
    const sorted = [...segments].sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);
    const turns = [];
    for (const segment of sorted) {
        const text = segment.text.trim();
        if (!text)
            continue;
        const last = turns[turns.length - 1];
        if (last && last.speaker === segment.speaker && segment.startMs <= last.endMs + 250) {
            last.text = `${last.text} ${text}`.trim();
            last.endMs = Math.max(last.endMs, segment.endMs);
        }
        else {
            turns.push({ speaker: segment.speaker, text, startMs: segment.startMs, endMs: segment.endMs });
        }
    }
    return turns;
}
function wordCount(turns) {
    return turns
        .map((turn) => turn.text.split(/\s+/).filter(Boolean).length)
        .reduce((sum, count) => sum + count, 0);
}
function talkRatio(turns) {
    const counts = { agent: 0, user: 0 };
    for (const turn of turns) {
        if (turn.speaker === 'agent' || turn.speaker === 'user')
            counts[turn.speaker] += turn.text.split(/\s+/).filter(Boolean).length;
    }
    const total = counts.agent + counts.user;
    if (total === 0)
        return { agent: 0, user: 0 };
    return { agent: counts.agent / total, user: counts.user / total };
}
