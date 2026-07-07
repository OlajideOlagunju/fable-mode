# Fable Mode — a model-gated Claude Code plugin

A Claude Code plugin that makes the **Fable Method** working discipline switch on
**automatically on every model _except_ Fable 5**. Fable 5 authored the method and already
works this way, so it gets nothing; every other model (Sonnet 5, Opus 4.8, Haiku 4.5,
anything else) gets the discipline injected.

It's two parts, bundled together:

- **Skill** — `The Fable Method`: a five-gate task loop (Scope → Evidence → Adversarial
  reasoning → Verify → Calibrated report) plus standing working habits.
- **Hook** — a `UserPromptSubmit` gate that reads the live session model and injects the
  activation directive unless the model is **Fable 5**.

## Why a hook (and not just the skill)?

A skill is model-invoked — the model decides whether to load it. That can't reliably
condition on "which model am I?" A hook runs deterministically every turn, reads the real
model, and gates on it. It stays silent for exactly one model — `claude-fable-5` (any suffix
or point release) — and activates for everything else. If the model can't be determined, it
activates (fails loud, never silently off).

## Requirements

- **Claude Code** with plugin support.
- **Node.js** on `PATH` (the gate is a small `.mjs` script; no dependencies).

## Install (recommended — via the marketplace)

```
/plugin marketplace add OlajideOlagunju/fable-mode
/plugin install fable-mode@fable-mode-marketplace
```

That's it — it activates on your next turn (unless you're on Fable 5).

## Install (manual — no plugin system)

Copy the plugin's two pieces into your user config:

- `fable-mode/skills/fable-mode/SKILL.md` → `~/.claude/skills/fable-mode/SKILL.md`
- `fable-mode/hooks/fable-mode-gate.mjs` → `~/.claude/hooks/fable-mode-gate.mjs`

Then add this to `~/.claude/settings.json` (merge into any existing `hooks` block; fix the
path to where you dropped the script):

```json
{
  "hooks": {
    "UserPromptSubmit": [
      { "hooks": [ { "type": "command", "command": "node \"/absolute/path/to/fable-mode-gate.mjs\"" } ] }
    ]
  }
}
```

> Don't run **both** the plugin install and the manual install on the same machine — the hook
> would fire twice and inject the directive twice.

## How to verify it's working

Pipe a fake payload straight into the gate:

```
echo '{"model":"claude-fable-5"}'          | node fable-mode/hooks/fable-mode-gate.mjs   # emits nothing (silent)
echo '{"model":"claude-sonnet-5"}'         | node fable-mode/hooks/fable-mode-gate.mjs   # emits activation JSON
echo '{"model":"claude-opus-4-8"}'         | node fable-mode/hooks/fable-mode-gate.mjs   # emits activation JSON
echo '{"model":"claude-haiku-4-5-2025..."}'| node fable-mode/hooks/fable-mode-gate.mjs   # emits activation JSON
```

## Layout

```
.claude-plugin/marketplace.json        # marketplace manifest (lists the plugin)
fable-mode/
  .claude-plugin/plugin.json           # plugin manifest
  hooks/hooks.json                     # registers the UserPromptSubmit gate
  hooks/fable-mode-gate.mjs            # the model-gating logic
  skills/fable-mode/SKILL.md           # the Fable Method skill
```

## License

MIT — see [LICENSE](LICENSE).
