#!/usr/bin/env node
// fable-mode-gate.mjs — Claude Code UserPromptSubmit hook.
//
// Activates the Fable Method working discipline on EVERY model EXCEPT Fable 5.
// Rationale: Fable 5 already works this way (it authored the method), so it needs no
// reminder. Every other model gets the discipline injected:
//   claude-fable-5[...]        -> Fable 5   -> SILENT
//   claude-sonnet-5            -> not Fable 5 -> activate
//   claude-opus-4-8[1m]        -> not Fable 5 -> activate
//   claude-haiku-4-5-20251001  -> not Fable 5 -> activate
// Unknown / undetectable model -> activate (fail loud, never silently off).

import { readFileSync } from 'node:fs';

function readStdin() {
  try {
    return readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

// Parse a Claude model id into { name, major }, or null if unrecognizable.
// claude-fable-5 -> {name:'fable', major:5}; claude-opus-4-8 -> {name:'opus', major:4}
function parseModel(modelId) {
  if (typeof modelId !== 'string') return null;
  const m = modelId.match(/claude-([a-z]+)-(\d+)/i);
  return m ? { name: m[1].toLowerCase(), major: parseInt(m[2], 10) } : null;
}

// Most recent assistant model id recorded in a transcript JSONL file, or null.
function modelFromTranscript(path) {
  if (!path) return null;
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    return null;
  }
  const lines = text.split(/\r?\n/);
  for (let i = lines.length - 1; i >= 0; i--) {
    const match = lines[i] && lines[i].match(/"model"\s*:\s*"(claude-[^"]+)"/);
    if (match) return match[1];
  }
  return null;
}

let input = {};
try {
  input = JSON.parse(readStdin());
} catch {
  /* malformed / empty stdin -> fall through to defaults */
}

// Prefer an explicit model on the hook payload; fall back to the transcript.
const model =
  (typeof input.model === 'string' && input.model.startsWith('claude-') && input.model) ||
  modelFromTranscript(input.transcript_path) ||
  null;

const parsed = parseModel(model);
const isFable5 = parsed !== null && parsed.name === 'fable' && parsed.major === 5;

if (isFable5) {
  // Fable 5 IS the method — stay silent.
  process.exit(0);
}

const reason = model
  ? `The running model (${model}) is not Fable 5, so the Fable Method working discipline applies.`
  : 'The running model could not be identified, so the Fable Method working discipline applies by default.';

const directive =
  `FABLE MODE IS ACTIVE for this session. ${reason} ` +
  'Load the `fable-mode` skill and follow its five-gate loop ' +
  '(Scope → Evidence → Adversarial reasoning → Verify → Calibrated report) ' +
  'plus its standing habits on any non-trivial task. ' +
  'Skip the gates for trivial one-file edits or simple lookups.';

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'UserPromptSubmit',
      additionalContext: directive,
    },
  }),
);
process.exit(0);
