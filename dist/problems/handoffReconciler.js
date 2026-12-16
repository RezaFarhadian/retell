"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reconcileHandoff = reconcileHandoff;
exports.isTerminal = isTerminal;
const rank = {
    queued: 0,
    ringing: 1,
    connected: 2,
    transferring: 3,
    completed: 4,
    failed: 4,
};
function reconcileHandoff(events) {
    if (events.length === 0) {
        throw new Error('reconcileHandoff requires at least one event');
    }
    const sorted = [...events].sort((a, b) => a.atMs - b.atMs || rank[a.state] - rank[b.state]);
    return sorted.reduce((best, current) => {
        const bestRank = rank[best.state];
        const currentRank = rank[current.state];
        if (currentRank > bestRank)
            return current;
        if (currentRank === bestRank && current.atMs > best.atMs)
            return current;
        return best;
    });
}
function isTerminal(state) {
    return state === 'completed' || state === 'failed';
}
