#!/usr/bin/env node
// fable-mode-gate.mjs — Claude Code UserPromptSubmit hook.
//
// Activates the Fable Method working discipline ONLY when the current session
// model is NOT a Claude 5-family model. On any Claude 5+ model it stays silent.
//
// Model classification parses the FAMILY MAJOR VERSION from the id — never a
// substring match, because Haiku 4.5's id contains "-5" but is family 4:
//   claude-opus-4-8[1m]        -> major 4  -> NON-5  -> activate
//   claude-haiku-4-5-20251001  -> major 4  -> NON-5  -> activate  (4.5, not family 5)
//   claude-sonnet-5            -> major 5  -> FIVE   -> silent
//   claude-fable-5             -> major 5  -> FIVE   -> silent
// Unknown / undetectable model -> activate (fail loud, never silently off).

import { readFileSync } from 'node:fs';

function readStdin() {
  try {
    return readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

// Family major-version number for a Claude model id, or null if unrecognizable.
function majorVersionOf(modelId) {
  if (typeof modelId !== 'string') return null;
  // claude-<name>-<major>[-<minor>][-<date>][suffix]
  const m = modelId.match(/claude-[a-z]+-(\d+)/i);
  return m ? parseInt(m[1], 10) : null;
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

const major = majorVersionOf(model);
const isFiveFamily = major !== null && major >= 5;

if (isFiveFamily) {
  // Claude 5+ — the Fable Method skill stays dormant. Emit nothing.
  process.exit(0);
}

const reason = model
  ? `The running model (${model}) is not a Claude 5-family model, so the Fable Method working discipline applies.`
  : 'The running model could not be confirmed as Claude 5-family, so the Fable Method working discipline applies by default.';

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
