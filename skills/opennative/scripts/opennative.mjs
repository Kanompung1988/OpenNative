#!/usr/bin/env node
// OpenNative: scan and compile context files, and measure the token tax in your own sessions.
// No dependencies, no network. It only reads local files, and `seal` writes one header line.
import { createHash } from 'node:crypto';
import { copyFileSync, createReadStream, existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, count, detect, estimate, languages, literals, RATES, tidy } from './text.mjs';

export { check, detect, estimate, languages, literals, RATES };

// ---------- compile ----------

const HEADER = /^<!-- opennative: compiled from (\S+) sha256:([0-9a-f]{12})[^\n]*-->\n+/;
const hash = (text) => createHash('sha256').update(tidy(text)).digest('hex').slice(0, 12);

/** Builds in a project whose source was edited after compiling. */
export function stale(dir) {
  return contextFiles(dir).flatMap((file) => {
    const head = HEADER.exec(tidy(readFileSync(file, 'utf8')));
    if (!head) return [];
    const source = join(dirname(file), head[1]);
    return existsSync(source) && hash(readFileSync(source, 'utf8')) !== head[2] ? [relative(dir, source)] : [];
  });
}

function markdownIn(dir) {
  try {
    return readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.md')).map((f) => join(dir, f));
  } catch { return []; }
}

export function contextFiles(dir) {
  return [
    ...['CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md', 'GEMINI.md', '.claude/CLAUDE.md', '.github/copilot-instructions.md'].map((f) => join(dir, f)),
    ...markdownIn(join(dir, '.claude', 'rules')),
  ].filter((f) => existsSync(f));
}

function scan(dir) {
  const home = join(homedir(), '.claude');
  const files = [
    ...contextFiles(dir).map((f) => [relative(dir, f), f]),
    ...[join(home, 'CLAUDE.md'), ...markdownIn(join(home, 'rules'))].filter((f) => existsSync(f)).map((f) => ['~' + f.slice(homedir().length), f]),
  ];
  const rows = files.map(([name, f]) => [name, estimate(readFileSync(f, 'utf8'))]).filter(([, e]) => e.native * 5 >= e.now);
  if (!rows.length) return say('No context file here is written in a tracked non-English language. Nothing to compile.');
  say('Worth compiling, because every session loads them:\n');
  for (const [name, e] of rows) say(`  ${name.padEnd(36)}${fmt(e.now).padStart(7)} tokens, ${pct(e.native, e.now)} of them non-English text`);
}

/** Keeps the original as CLAUDE.th.md and prints the steps for writing the English build. */
function compile(file) {
  if (!existsSync(file)) fail(`No such file: ${file}`);
  const text = readFileSync(file, 'utf8');
  const built = HEADER.exec(tidy(text));
  let source;
  if (built) {
    source = join(dirname(file), built[1]);
    if (!existsSync(source)) fail(`${file} is a build of ${built[1]}, but that file is gone.`);
  }
  const [lang] = Object.entries(languages(built ? readFileSync(source, 'utf8') : text)).sort((a, b) => b[1] - a[1])[0] || [];
  if (!lang) fail(`${file} is not written in a tracked non-English language. Nothing to compile.`);
  if (!built) {
    source = file.replace(/(\.\w+)?$/, `.${lang}$1`);
    if (existsSync(source)) fail(`${source} already exists. Remove or rename it first.`);
    copyFileSync(file, source);
  }
  const cli = fileURLToPath(import.meta.url);
  const fill = { cli: `node "${cli.replaceAll('\\', '/')}"`, source, build: file, language: RATES[lang][0] };
  say(readFileSync(join(dirname(cli), '..', 'references', 'compile.md'), 'utf8').replace(/{{(\w+)}}/g, (_, k) => fill[k]));
}

function seal(sourcePath, buildPath) {
  const source = readFileSync(sourcePath, 'utf8');
  const build = tidy(readFileSync(buildPath, 'utf8')).replace(HEADER, '');
  if (dirname(resolve(sourcePath)) !== dirname(resolve(buildPath))) fail('The source and the build must be in the same folder.');
  if (/\s/.test(basename(sourcePath))) fail('The source file name must not contain spaces.');
  const { missing, warnings } = check(source, build);
  if (missing.length) {
    say(`NOT SEALED: ${missing.length} literal(s) from ${sourcePath} are missing in ${buildPath}:\n`);
    for (const [value, kind] of missing) say(`  ${kind.padEnd(11)}${value.split('\n').slice(0, 3).join(' | ').slice(0, 110)}`);
    process.exit(1);
  }
  const name = basename(sourcePath);
  writeFileSync(buildPath, `<!-- opennative: compiled from ${name} sha256:${hash(source)}. Edit ${name}, then run /opennative compile -->\n\n${build}`);
  const before = estimate(source).now, after = estimate(build).now;
  say(`Sealed. ${literals(source).size} literals intact.`);
  say(`Estimated Claude tokens per session: ${fmt(before)} -> ${fmt(after)} (-${pct(before - after, before)})`);
  for (const w of warnings) say(`Check by eye, ${w}`);
}

// ---------- tax ----------

const PLACES = {
  prompts: 'Your prompts',
  replies: 'Replies to you',
  hidden: 'Hidden work (tool calls, plans, subagents)',
  reads: 'Files and output the agent read',
};

/** Splits one transcript entry into [place, text] pairs. */
export function pieces(entry) {
  const content = entry.message?.content;
  if (entry.type !== 'user' && entry.type !== 'assistant') return [];
  if (entry.isMeta || entry.isCompactSummary || content == null) return [];
  if (typeof content === 'string') return [[entry.type === 'user' ? (entry.isSidechain ? 'hidden' : 'prompts') : 'replies', content]];
  return content.flatMap((b) => {
    if (b.type === 'text') return [[entry.isSidechain ? 'hidden' : entry.type === 'user' ? 'prompts' : 'replies', b.text]];
    if (b.type === 'thinking') return [['hidden', b.thinking || '']];
    if (b.type === 'tool_use') return [['hidden', Object.values(b.input || {}).map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join('\n')]];
    if (b.type === 'tool_result') {
      const c = b.content;
      return [['reads', typeof c === 'string' ? c : (c || []).filter((x) => x.type === 'text').map((x) => x.text).join('\n')]];
    }
    return [];
  });
}

/** Lines that may hold tracked text. Transcripts run to gigabytes, so test raw bytes and decode only hits. */
export async function* nativeLines(file) {
  const lead = /[\xC4-\xE1\xE3-\xEF]/; // UTF-8 lead bytes of the tracked scripts; skips accents, dashes, emoji
  let rest = '';
  for await (const chunk of createReadStream(file, { encoding: 'latin1', highWaterMark: 1 << 20 })) {
    const lines = chunk.split('\n');
    lines[0] = rest + lines[0];
    rest = lines.pop();
    for (const line of lines) if (lead.test(line)) yield Buffer.from(line, 'latin1').toString('utf8');
  }
  if (lead.test(rest)) yield Buffer.from(rest, 'latin1').toString('utf8');
}

async function tax(days, root) {
  if (!existsSync(root)) fail(`No Claude Code sessions found in ${root}`);
  const since = Date.now() - days * 864e5;
  const files = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.jsonl')).map((f) => join(root, f))
    .filter((f) => statSync(f).mtimeMs >= since);
  const seen = new Set(), langs = {};
  const sum = Object.fromEntries(Object.keys(PLACES).map((k) => [k, { native: 0, saved: 0 }]));
  for (const file of files) {
    for await (const line of nativeLines(file)) {
      let entry;
      try { entry = JSON.parse(line); } catch { continue; }
      if (seen.has(entry.uuid) || !(Date.parse(entry.timestamp) >= since)) continue;
      if (entry.uuid) seen.add(entry.uuid);
      for (const [place, text] of pieces(entry)) {
        const e = estimate(text);
        if (!e.native) continue;
        sum[place].native += e.native; sum[place].saved += e.saved;
        for (const [l, n] of Object.entries(languages(text))) langs[l] = (langs[l] || 0) + n * RATES[l][1];
      }
    }
  }
  const total = Object.values(sum).reduce((a, s) => ({ native: a.native + s.native, saved: a.saved + s.saved }), { native: 0, saved: 0 });
  say(`OPENNATIVE  token tax, last ${days} days, ${files.length} session file${files.length === 1 ? '' : 's'}\n`);
  if (!total.native) return say('No text in a tracked non-English language. You are paying no token tax.');
  const max = Math.max(...Object.values(sum).map((s) => s.saved));
  say(`  ${''.padEnd(44)}${'tokens'.padStart(11)}${'tax'.padStart(11)}`);
  for (const [k, label] of Object.entries(PLACES)) {
    say(`  ${label.padEnd(44)}${fmt(sum[k].native).padStart(11)}${fmt(sum[k].saved).padStart(11)}  ${'█'.repeat(Math.round((sum[k].saved / max) * 20))}`);
  }
  say(`  ${'Total'.padEnd(44)}${fmt(total.native).padStart(11)}${fmt(total.saved).padStart(11)}`);
  say(`\n  Languages: ${Object.entries(langs).filter(([, n]) => n >= total.native / 100).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([l, n]) => `${RATES[l][0]} ${pct(n, total.native)}`).join(', ')}`);
  say('  tokens = spent on non-English text. tax = what the same content in English would have saved.');
  say('  Not all of it is avoidable: it includes UI text and documents you wanted in your language.');
  say('  Estimated from rates measured on Claude. Each text is counted once, not again on every turn.');
}

// ---------- command line ----------

const say = (s) => console.log(s);
const fail = (s) => { console.error(s); process.exit(1); };
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const pct = (part, whole) => `${Math.round((100 * part) / (whole || 1))}%`;

async function main([cmd, ...args]) {
  if (cmd === 'scan') return scan(resolve(args[0] || '.'));
  if (cmd === 'compile') return args[0] ? compile(args[0]) : scan(resolve('.'));
  if (cmd === 'seal' && args.length === 2) return seal(...args);
  if (cmd === 'tax') {
    const at = args.indexOf('--days');
    const days = at < 0 ? 30 : Number(args[at + 1]);
    if (!(days > 0)) fail('--days needs a number above 0');
    return tax(days, join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'projects'));
  }
  fail('Usage: opennative.mjs compile [file] | scan [folder] | seal <source.md> <build.md> | tax [--days 30]');
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
