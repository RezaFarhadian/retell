# Retell AI React Engineer Package

This repo contains five small TypeScript projects inspired by the Retell AI senior React/frontend role:

1. Prompt composition and diffing for agent workflows
2. Transcript turn aggregation for voice conversations
3. Guardrail evaluation for AI responses
4. Call analytics aggregation for dashboarding
5. Handoff state reconciliation for out-of-order events

## Run

```bash
npm test
```

The test command compiles the TypeScript sources with `tsc` and runs the bundled assertions in `dist/test/run-tests.js`.

## Files

- `src/problems/*.ts` — the five solutions
- `src/test/run-tests.ts` — self-contained test runner
- `src/index.ts` — single export surface
