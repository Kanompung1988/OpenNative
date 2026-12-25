// Loads the skill's rules once per session, on the first prompt that is not in English.
// Sessions in English never load them. A failure here must never block the user's prompt.
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { detect, RATES, stale } from '../skills/opennative/scripts/opennative.mjs';

const SKILL = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'opennative', 'SKILL.md');
const STATE = join(process.env.CLAUDE_PLUGIN_DATA || join(tmpdir(), 'opennative'), 'sessions');
const COMMAND = /^\/(?:opennative:)?opennative(?:\s+(\S+))?/;

const read = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return {}; } };

function rules(lang) {
  const body = readFileSync(SKILL, 'utf8').replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---\n/, '').split('\n## Commands')[0].trim();
  return `The user writes in ${RATES[lang][0]}. The opennative skill is on. Its rules follow in full, `
    + `so don't invoke the skill to load them.\n\n${body}`;
}

function cleanUp() {
  for (const f of readdirSync(STATE)) {
    const file = join(STATE, f);
    if (Date.now() - statSync(file).mtimeMs > 14 * 864e5) rmSync(file);
  }
}

function run(event) {
  mkdirSync(STATE, { recursive: true });
  const file = join(STATE, `${String(event.session_id).replace(/[^\w-]/g, '')}.json`);
  const state = read(file);
  const save = (change) => writeFileSync(file, JSON.stringify({ ...state, ...change }));

  if (event.hook_event_name === 'SessionStart') {
    cleanUp();
    // Compacting can summarise the rules away, so load them again on the next prompt.
    if (event.source === 'compact' && state.loaded) save({ loaded: false });
    const old = stale(event.cwd);
    return old.length ? { systemMessage: `OpenNative: ${old.join(', ')} changed since it was compiled. Run /opennative compile to update the English build.` } : null;
  }

  const prompt = event.prompt || '';
  const command = COMMAND.exec(prompt);
  if (command) {
    // The command loads the skill itself. Only remember whether it is on.
    save({ off: command[1] === 'off', loaded: true });
    return null;
  }
  if (process.env.OPENNATIVE_INTERPRETER === '1') return null; // the interpreter gives its own rules
  if (state.loaded || state.off) return null;
  const lang = detect(prompt);
  if (!lang) return null;
  save({ loaded: true });
  return { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: rules(lang) } };
}

try {
  const out = run(JSON.parse(readFileSync(0, 'utf8')));
  if (out) process.stdout.write(JSON.stringify(out));
} catch (e) {
  process.stderr.write(`opennative hook: ${e.message}\n`);
}
