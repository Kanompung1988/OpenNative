import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { check, detect, estimate, languages, literals, nativeLines, pieces, RATES, stale } from '../skills/opennative/scripts/opennative.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLI = join(ROOT, 'skills/opennative/scripts/opennative.mjs');
const temp = () => mkdtempSync(join(tmpdir(), 'opennative-test-'));
const run = (args, opts = {}) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', ...opts });

test('detects the language a prompt is written in', () => {
  const prompts = {
    th: 'ช่วย refactor ฟังก์ชัน handleSubmit ใน src/components/LoginForm.tsx ให้ใช้ react-hook-form แทน useState',
    ja: 'auth.ts の verifyToken を jwt.verify に直してください',
    zh: '把 auth.ts 里的 verifyToken 改成用 jwt.verify',
    ko: 'auth.ts의 verifyToken이 jwt.verify를 쓰도록 고쳐줘',
    vi: 'Sửa hàm verifyToken trong auth.ts để dùng jwt.verify nhé',
    ru: 'Исправь verifyToken в auth.ts',
  };
  for (const [lang, text] of Object.entries(prompts)) assert.equal(detect(text), lang, text);
});

test('leaves English prompts alone, even with foreign text in code or accents', () => {
  for (const text of [
    'Fix the crash in auth.ts when the token is missing',
    'The café résumé page is naïve about encoding',
    'Why does this fail?\n```\nconst label = "บันทึกข้อมูลเรียบร้อยแล้ว";\n```',
    'Replace the long explanation of the billing flow in the settings page header with the word ตกลง please',
    '',
  ]) assert.equal(detect(text), null, text);
});

test('mixed Chinese characters count as Japanese only next to kana', () => {
  assert.ok(languages('東京タワーに行く').ja);
  assert.ok(languages('北京大学').zh);
});

test('the rates in the script match the published measurement', () => {
  const data = JSON.parse(readFileSync(join(ROOT, 'benchmarks/results/token-tax.json'), 'utf8'));
  const model = 'Claude Opus 5.6';
  for (const [lang, [, perChar, tax]] of Object.entries(RATES)) {
    assert.equal(tax, data.tax[model][lang], lang);
    assert.equal(perChar, data.tokens_per_character[model][lang], lang);
  }
});

test('estimate: English has no tax, Thai does', () => {
  assert.equal(estimate('plain English').saved, 0);
  const e = estimate('ห้ามแก้ไฟล์ migration เก่า');
  assert.ok(e.now > e.english && e.saved > 0);
});

const THAI = `# กฎของโปรเจกต์

- ใช้ \`pnpm\` เท่านั้น ห้ามใช้ npm
- ห้ามแก้ไฟล์ใน src/db/migrations/ ที่ merge แล้ว
- timeout ของ API ต้องไม่เกิน ๓๐ วินาที
- ดูรายละเอียดที่ https://example.com/docs/api?v=2 และเรียก getUserById

\`\`\`bash
pnpm test --run
\`\`\`
`;
const ENGLISH = `# Project rules

- Reply to the user in Thai.
- Use \`pnpm\` only. Never use npm.
- Never edit files in src/db/migrations/ that are already merged.
- API timeouts must not exceed 30 seconds.
- See https://example.com/docs/api?v=2 for details, and call getUserById.

\`\`\`bash
pnpm test --run
\`\`\`
`;

test('check passes a faithful build and names every lost literal', () => {
  assert.deepEqual(check(THAI, ENGLISH).missing, []);
  const broken = ENGLISH.replace('getUserById', 'the user lookup').replace('30', '60').replace('pnpm test --run', 'pnpm test');
  const lost = check(THAI, broken).missing.map(([v]) => v);
  assert.ok(lost.includes('getUserById'));
  assert.ok(lost.includes('30'));
  assert.ok(lost.some((v) => v.includes('pnpm test --run')));
});

test('check does not accept a number hidden inside a longer one', () => {
  assert.equal(check('รอ 30 วินาที', 'Wait 300 seconds').missing.length, 1);
});

test('check warns when rules were dropped', () => {
  assert.equal(check(THAI, ENGLISH.replace(/- Reply.*\n- Use.*\n/, '')).warnings.length, 1);
});

test('literals do not swallow the native text around them', () => {
  assert.deepEqual([...literals('ดูที่https://a.dev/xแล้วแก้src/a.tsด้วย').keys()], ['https://a.dev/x', 'src/a.ts']);
});

test('compile keeps the original, prints the steps, and reuses the source of a build', () => {
  const dir = temp();
  writeFileSync(join(dir, 'CLAUDE.md'), THAI);
  const first = run(['compile', 'CLAUDE.md'], { cwd: dir });
  assert.equal(first.status, 0, first.stderr);
  assert.equal(readFileSync(join(dir, 'CLAUDE.th.md'), 'utf8'), THAI);
  assert.match(first.stdout, /from Thai to English/);
  assert.doesNotMatch(first.stdout, /{{/);
  assert.match(run(['compile', 'CLAUDE.md'], { cwd: dir }).stderr, /already exists/);
  writeFileSync(join(dir, 'CLAUDE.md'), ENGLISH);
  run(['seal', 'CLAUDE.th.md', 'CLAUDE.md'], { cwd: dir });
  assert.equal(run(['compile', 'CLAUDE.md'], { cwd: dir }).status, 0);
  assert.equal(readFileSync(join(dir, 'CLAUDE.th.md'), 'utf8'), THAI);
  writeFileSync(join(dir, 'AGENTS.md'), ENGLISH);
  assert.match(run(['compile', 'AGENTS.md'], { cwd: dir }).stderr, /Nothing to compile/);
});

test('seal writes a header once, and stale notices an edited source', () => {
  const dir = temp();
  writeFileSync(join(dir, 'CLAUDE.th.md'), THAI);
  writeFileSync(join(dir, 'CLAUDE.md'), ENGLISH);
  for (let i = 0; i < 2; i++) assert.equal(run(['seal', 'CLAUDE.th.md', 'CLAUDE.md'], { cwd: dir }).status, 0);
  const sealed = readFileSync(join(dir, 'CLAUDE.md'), 'utf8');
  assert.equal(sealed.match(/opennative: compiled from/g).length, 1);
  assert.ok(sealed.endsWith(ENGLISH));
  assert.deepEqual(stale(dir), []);
  writeFileSync(join(dir, 'CLAUDE.th.md'), THAI.replace(/\n/g, '\r\n'));
  assert.deepEqual(stale(dir), [], 'a CRLF checkout is not an edit');
  writeFileSync(join(dir, 'CLAUDE.th.md'), THAI + '- กฎใหม่\n');
  assert.deepEqual(stale(dir), ['CLAUDE.th.md']);
});

test('seal refuses a build that lost a literal and leaves it untouched', () => {
  const dir = temp();
  const bad = ENGLISH.replace('getUserById', 'it');
  writeFileSync(join(dir, 'CLAUDE.th.md'), THAI);
  writeFileSync(join(dir, 'CLAUDE.md'), bad);
  const out = run(['seal', 'CLAUDE.th.md', 'CLAUDE.md'], { cwd: dir });
  assert.equal(out.status, 1);
  assert.match(out.stdout, /getUserById/);
  assert.equal(readFileSync(join(dir, 'CLAUDE.md'), 'utf8'), bad);
});

test('scan lists non-English context files only', () => {
  const dir = temp(), home = temp();
  mkdirSync(join(dir, '.claude/rules/web'), { recursive: true });
  writeFileSync(join(dir, 'CLAUDE.md'), THAI);
  writeFileSync(join(dir, 'AGENTS.md'), ENGLISH);
  writeFileSync(join(dir, '.claude/rules/web/ui.md'), THAI);
  const out = run(['scan', dir], { env: { ...process.env, HOME: home, USERPROFILE: home } }).stdout;
  assert.match(out, /CLAUDE\.md/);
  assert.match(out, /ui\.md/);
  assert.doesNotMatch(out, /AGENTS\.md/);
});

test('tax sorts transcript text by who reads it', () => {
  const says = (type, content, extra) => pieces({ type, message: { content }, ...extra }).map(([place]) => place);
  assert.deepEqual(says('user', 'สวัสดี'), ['prompts']);
  assert.deepEqual(says('user', [{ type: 'tool_result', content: 'ไฟล์' }]), ['reads']);
  assert.deepEqual(says('assistant', [{ type: 'text', text: 'เสร็จ' }, { type: 'tool_use', input: { a: 'แผน' } }]), ['replies', 'hidden']);
  assert.deepEqual(says('user', 'งานย่อย', { isSidechain: true }), ['hidden']);
  assert.deepEqual(says('user', 'skill text', { isMeta: true }), []);
});

test('tax reads transcripts end to end and skips repeated and old entries', async () => {
  const home = temp(), dir = join(home, 'projects', 'demo');
  mkdirSync(dir, { recursive: true });
  const entry = (uuid, content, timestamp = new Date().toISOString()) => JSON.stringify({ type: 'user', uuid, timestamp, message: { role: 'user', content } });
  const text = 'ก'.repeat(1000);
  writeFileSync(join(dir, 's.jsonl'), [entry('a', text), entry('a', text), entry('b', 'English'), entry('c', text, '2020-01-01T00:00:00Z'), '{broken ก'].join('\n'));
  const lines = [];
  for await (const l of nativeLines(join(dir, 's.jsonl'))) lines.push(l);
  assert.equal(lines.length, 4);
  const out = run(['tax'], { env: { ...process.env, CLAUDE_CONFIG_DIR: home } });
  assert.equal(out.status, 0, out.stderr);
  const total = Math.round(1000 * RATES.th[1]);
  assert.match(out.stdout, new RegExp(`Your prompts\\s+${total}\\s`));
});

// ---------- hook ----------

function session() {
  const data = temp();
  return (event) => {
    const out = execFileSync(process.execPath, [join(ROOT, 'hooks/opennative.mjs')], {
      encoding: 'utf8', input: typeof event === 'string' ? event : JSON.stringify({ session_id: 's1', cwd: ROOT, ...event }),
      // Without the marker of a session that runs these tests with its own interpreter on.
      env: { ...process.env, OPENNATIVE_INTERPRETER: '', CLAUDE_PLUGIN_DATA: data },
    });
    return out ? JSON.parse(out) : null;
  };
}
const prompt = (text, session_id = 's1') => ({ hook_event_name: 'UserPromptSubmit', prompt: text, session_id });

test('hook loads the rules once, on the first non-English prompt', () => {
  const send = session();
  assert.equal(send(prompt('fix the login bug')), null);
  const text = send(prompt('แก้บั๊กหน้า login ให้หน่อย')).hookSpecificOutput.additionalContext;
  assert.match(text, /writes in Thai/);
  assert.match(text, /Work in English/);
  assert.doesNotMatch(text, /\$ARGUMENTS|CLAUDE_SKILL_DIR|^---/m);
  assert.ok(text.length < 10000, 'over the hook output limit');
  assert.equal(send(prompt('แก้อีกที่ด้วย')), null);
  assert.ok(send(prompt('แก้บั๊กหน้า login ให้หน่อย', 's2')), 'a new session loads them again');
});

test('hook loads the rules again after compaction, unless switched off', () => {
  const send = session();
  const compact = { hook_event_name: 'SessionStart', source: 'compact' };
  send(prompt('แก้บั๊กหน้า login ให้หน่อย'));
  send(compact);
  assert.ok(send(prompt('ทำต่อเลย')));
  assert.equal(send(prompt('/opennative:opennative off')), null);
  send(compact);
  assert.equal(send(prompt('ทำต่อเลย')), null);
});

test('hook tells the user about a stale build, and never fails on bad input', () => {
  const dir = temp(), send = session();
  writeFileSync(join(dir, 'CLAUDE.th.md'), THAI);
  writeFileSync(join(dir, 'CLAUDE.md'), `<!-- opennative: compiled from CLAUDE.th.md sha256:000000000000. x -->\n\n${ENGLISH}`);
  assert.match(send({ hook_event_name: 'SessionStart', source: 'startup', cwd: dir }).systemMessage, /CLAUDE\.th\.md/);
  assert.equal(send('not json'), null);
});
