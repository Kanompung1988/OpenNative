// Draws the README pictures from the measured results, so no number in them is typed by hand.
//   node assets/src/render.mjs [name ...]   needs Chrome, and a connection for the fonts
// tax-example.txt is the real output of `tax` on one session of the benchmark.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (f) => readFileSync(join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const tax = JSON.parse(read('benchmarks/results/token-tax.json'));
const ab = JSON.parse(read('benchmarks/results/session-opus.json'));
const both = JSON.parse(read('benchmarks/results/session-2-opus-interpreter.json'));
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));
if (!CHROME) throw new Error('Chrome not found. Set CHROME to its path.');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const rich = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const thai = (s) => (s.match(/[\u0E00-\u0E7F]/g) || []).length;
const squares = (n, cls) => `<div class="sq ${cls}">${'<i></i>'.repeat(n)}</div>`;

/** The small part of Markdown that replies use: paragraphs, lists and tables. */
function markdown(md) {
  return md.trim().split(/\n\n+/).map((block) => {
    const lines = block.split('\n');
    if (lines.every((l) => l.startsWith('- '))) return `<ul>${lines.map((l) => `<li>${rich(l.slice(2))}</li>`).join('')}</ul>`;
    if (lines[0].startsWith('|')) {
      const cells = (l) => l.slice(1, -1).split('|').map((c) => rich(c.trim()));
      return `<table><tr>${cells(lines[0]).map((c) => `<th>${c}</th>`).join('')}</tr>${lines.slice(2).map((l) => `<tr>${cells(l).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
    }
    return `<p>${lines.map(rich).join('<br>')}</p>`;
  }).join('');
}

const BASE = `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anuphan:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=block">
<style>
*{margin:0;padding:0;box-sizing:border-box}
:root{--ink:#16181d;--dim:#5d6470;--line:#e6e2dd;--orange:#ea5a1f;--blue:#257de0;--paper:#fff;--wash:#f7f3ee}
body{position:relative;overflow:hidden;font-family:"Plus Jakarta Sans","Anuphan",sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased}
code,pre,.mono{font-family:"JetBrains Mono","Anuphan",monospace}
.sq{display:flex;flex-wrap:wrap;gap:6px}.sq i{width:20px;height:20px;border-radius:6px}
.sq.o i{background:var(--orange)}.sq.b i{background:var(--blue)}
.mark{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:#fff;border-radius:16px;padding:12px;width:62px;height:62px;align-content:center}
.mark i{aspect-ratio:1;border-radius:2.5px;background:var(--orange)}.mark i:nth-child(n+9){background:var(--blue)}
.card{background:var(--paper);border:1px solid var(--line);border-radius:24px;box-shadow:0 18px 40px rgba(60,30,10,.08)}
.sheet{background:radial-gradient(700px 420px at 0 0,#ffe9dc,transparent 60%),radial-gradient(700px 420px at 100% 100%,#dfecfc,transparent 60%),var(--wash)}
</style>`;

function banner(lang) {
  const t = {
    en: { a: 'Your language.', b: 'Fewer tokens.', size: 84, sub: 'You read full replies in your language. Claude writes and rereads them in English.', chips: ['Every paragraph checked', 'No API key', 'Open source'], foot: 'An interpreter for Claude Code', you: 'You read', it: 'Claude writes' },
    th: { a: 'อ่านไทยเต็มๆ', b: 'ใช้ token น้อยลง', size: 74, sub: 'คุณอ่านคำตอบภาษาไทยครบทุกย่อหน้า ส่วน Claude เขียนและอ่านซ้ำเป็นอังกฤษ', chips: ['ตรวจทุกย่อหน้า', 'ไม่ต้องมี API key', 'Open source'], foot: 'ล่ามสำหรับ Claude Code', you: 'คุณอ่าน', it: 'Claude เขียน' },
  }[lang];
  const { en, th } = tax.example;
  return { name: lang === 'en' ? 'banner' : 'banner-th', w: 1280, h: 640, scale: 1.25, html: `<style>
body{color:#fff;background:radial-gradient(760px 520px at 4% -10%,rgba(255,214,170,.45),transparent 62%),radial-gradient(720px 560px at 104% 112%,rgba(60,20,60,.55),transparent 62%),linear-gradient(128deg,#ee6a26 0%,#d2461a 52%,#9c2c1c 100%)}
.arc{position:absolute;border-radius:50%;border:1.5px solid rgba(255,255,255,.17)}
.lock{position:absolute;left:88px;top:78px;display:flex;align-items:center;gap:18px;font-size:36px;font-weight:800;letter-spacing:-.02em}
h1{position:absolute;left:85px;top:172px;font-size:${t.size}px;line-height:${lang === 'en' ? 1.06 : 1.3};font-weight:800;letter-spacing:${lang === 'en' ? '-.035em' : '-.01em'};white-space:nowrap}
h1 span{display:block;color:#ffe3cf}
.sub{position:absolute;left:88px;top:${lang === 'en' ? 378 : 388}px;width:570px;font-size:24px;line-height:1.5;font-weight:500}
.chips{position:absolute;left:88px;top:490px;display:flex;gap:12px}
.chip{border-radius:999px;padding:9px 18px;font-size:17px;font-weight:600;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.38);white-space:nowrap}
.chip b{display:inline-block;width:8px;height:8px;border-radius:50%;background:#ffe3cf;margin-right:9px;vertical-align:2px}
.foot{position:absolute;bottom:34px;font-size:15px;font-weight:600;color:rgba(255,255,255,.9)}
.say{position:absolute;color:var(--ink);background:#fff;border-radius:28px;padding:26px 28px;box-shadow:0 30px 50px rgba(70,15,5,.34)}
.say em{display:block;font-style:normal;font-size:14px;font-weight:700;color:var(--dim);margin-bottom:6px}.say p{font-size:20px;line-height:1.45;font-weight:600;margin-bottom:16px}
.say small{display:block;margin-top:15px;font-size:16px;font-weight:700;color:var(--dim)}.say small b{font-size:30px;font-weight:800;letter-spacing:-.02em;margin-right:7px}
.one{right:92px;top:66px;width:402px;transform:rotate(-2deg);border-bottom-left-radius:6px}.one small b{color:var(--orange)}
.two{right:60px;top:378px;width:352px;transform:rotate(1.6deg);border-bottom-right-radius:6px}.two small b{color:var(--blue)}
</style><span class="arc" style="width:880px;height:880px;right:-330px;top:-330px"></span><span class="arc" style="width:620px;height:620px;right:-170px;top:-120px;opacity:.6"></span>
<div class="lock"><span class="mark">${'<i></i>'.repeat(11)}</span>OpenNative</div>
<h1>${t.a}<span>${t.b}</span></h1><p class="sub">${t.sub}</p>
<div class="chips">${t.chips.map((c) => `<span class="chip"><b></b>${c}</span>`).join('')}</div>
<div class="say one"><em>${t.you}</em><p>${esc(th.text)}</p>${squares(th.tokens, 'o')}<small><b>${th.tokens}</b>tokens</small></div>
<div class="say two"><em>${t.it}</em><p>${esc(en.text)}</p>${squares(en.tokens, 'b')}<small><b>${en.tokens}</b>tokens</small></div>
<p class="foot" style="left:88px">${t.foot}</p>` };
}

/** One picture for a social post, 4:5. */
function post() {
  const { en, th } = tax.example;
  const long = JSON.parse(read('benchmarks/results/session-long-opus-interpreter.json'));
  const drop = (k) => `${Math.round((1 - long.summary.interpreter[k].mean / long.summary.baseline[k].mean) * 100)}%`;
  if (parseInt(drop('reply_thai_chars'), 10) > 3) throw new Error('The picture says the reader gets nearly as much Thai as before.');
  const stats = [[drop('cost_usd'), 'ค่าใช้จ่ายลดลง<br>รวมค่าแปลแล้ว'], [drop('output_tokens'), 'token ที่ Claude เขียน<br>ลดลง'], ['แทบเท่าเดิม', 'ปริมาณภาษาไทย<br>ที่ได้อ่าน']];
  return { name: 'post-th', w: 1080, h: 1350, scale: 2, html: `<style>
body{color:#fff;background:radial-gradient(900px 620px at 0 -6%,rgba(255,214,170,.5),transparent 62%),radial-gradient(900px 700px at 106% 104%,rgba(60,20,60,.6),transparent 62%),linear-gradient(150deg,#ee6a26 0%,#d2461a 52%,#9c2c1c 100%)}
.arc{position:absolute;border-radius:50%;border:2px solid rgba(255,255,255,.16)}
.lock{position:absolute;left:72px;top:66px;display:flex;align-items:center;gap:20px;font-size:42px;font-weight:800;letter-spacing:-.02em}.mark{width:72px;height:72px;border-radius:19px;padding:14px;gap:5px}
.free{position:absolute;right:72px;top:80px;font-size:24px;font-weight:700;border-radius:999px;padding:9px 24px;background:rgba(255,255,255,.16);border:1.5px solid rgba(255,255,255,.42)}
h1{position:absolute;left:68px;top:172px;font-size:104px;line-height:1.26;font-weight:800;letter-spacing:-.015em;white-space:nowrap}h1 span{display:block;color:#ffe3cf}
.sub{position:absolute;left:72px;top:446px;font-size:31px;line-height:1.5;font-weight:600}
.say{position:absolute;color:var(--ink);background:#fff;border-radius:34px;padding:28px 36px 24px;box-shadow:0 34px 60px rgba(70,15,5,.36)}
.say p{font-size:29px;line-height:1.4;font-weight:600;margin-bottom:18px;white-space:nowrap}.sq{gap:8px}.sq i{width:26px;height:26px;border-radius:8px}
.say small{display:block;margin-top:14px;font-size:24px;font-weight:700;color:var(--dim)}.say small b{font-size:52px;line-height:1;font-weight:800;letter-spacing:-.03em;margin-right:10px}
.one{left:58px;top:548px;width:782px;transform:rotate(-1.4deg);border-bottom-left-radius:8px}.one small b{color:var(--orange)}.two p{font-size:25.5px;letter-spacing:-.012em}
.two{right:56px;top:846px;width:800px;transform:rotate(1deg);border-bottom-right-radius:8px}.two small b{color:var(--blue)}
.stats{position:absolute;left:72px;right:72px;top:1072px;display:grid;grid-template-columns:repeat(3,auto);justify-content:space-between}.stats b{display:block;white-space:nowrap;font-size:70px;line-height:1.1;font-weight:800;letter-spacing:-.04em}.stats span{display:block;font-size:25px;line-height:1.35;font-weight:600;color:#ffe3cf}
.note{position:absolute;left:72px;top:1238px;font-size:20px;font-weight:500;color:rgba(255,255,255,.88)}
.foot{position:absolute;left:72px;bottom:38px}.foot b{font-size:27px;font-weight:700}
</style><span class="arc" style="width:1100px;height:1100px;right:-470px;top:-420px"></span><span class="arc" style="width:760px;height:760px;right:-250px;top:-170px;opacity:.6"></span>
<div class="lock"><span class="mark">${'<i></i>'.repeat(11)}</span>OpenNative</div><span class="free">ฟรี · Open source</span>
<h1>อ่านไทยเต็มๆ<span>ใช้ token น้อยลง</span></h1><p class="sub">ล่ามสำหรับ Claude Code ติดตั้ง 2 บรรทัด ไม่ต้องมี API key</p>
<div class="say one"><p>${esc(th.text)}</p>${squares(th.tokens, 'o')}<small><b>${th.tokens}</b>tokens ที่คุณอ่าน</small></div>
<div class="say two"><p>${esc(en.text)}</p>${squares(en.tokens, 'b')}<small><b>${en.tokens}</b>tokens ที่ Claude เขียน</small></div>
<div class="stats">${stats.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>
<p class="note">เทียบใช้กับไม่ใช้ ใน session ยาว 30 คำสั่ง ฝั่งละ ${long.runs} รอบ บน Claude Opus 5.6</p>
<p class="foot"><b>github.com/Kanompung1988/OpenNative</b></p>` };
}

/** One reply of an interpreter session, word for word: what the person reads and what the conversation holds. */
function screen(lang) {
  const PROMPT = 1, { replies: read_, replies_stored: kept } = both.rows.find((r) => r.arm === 'interpreter' && r.run === 3);
  const prompt = read('benchmarks/session-2/prompts.txt').split('\n---\n')[PROMPT].trim();
  const t = lang === 'en'
    ? { you: 'You type', a: 'On your screen', b: 'In the conversation', as: 'Claude Haiku translates it as Claude writes', bs: 'What Claude writes and reads back', ns: 'tokens if Claude wrote this itself', n: 'tokens' }
    : { you: 'คุณพิมพ์', a: 'บนหน้าจอของคุณ', b: 'ในบทสนทนาจริง', as: 'Claude Haiku แปลให้ระหว่างที่ Claude เขียน', bs: 'สิ่งที่ Claude เขียนและอ่านซ้ำ', ns: 'token ถ้า Claude เขียนเอง', n: 'token' };
  const side = (title, sub, md, cls, n, unit) => `<div class="card ${cls}"><header><h2>${title}</h2><span>${sub}</span></header><div class="md">${markdown(md)}</div><footer><b>${n.toLocaleString('en-US')}</b>${unit}</footer></div>`;
  return { name: lang === 'en' ? 'screen' : 'screen-th', w: 1280, h: 860, fit: true, html: `<style>
body{padding:36px 40px 44px}.ask{display:grid;grid-template-columns:auto 1fr;gap:18px;align-items:baseline;margin:0 auto 26px;font-size:18px;line-height:1.6;font-weight:600;background:#fff;border:1px solid var(--line);border-radius:20px;padding:16px 26px}.ask b{color:var(--dim);font-size:15px;white-space:nowrap}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:28px}
.card{padding:26px 30px 30px}header{border-bottom:1px solid var(--line);padding-bottom:14px;margin-bottom:18px}
h2{font-size:24px;font-weight:800;letter-spacing:-.02em}header span{font-size:15.5px;font-weight:600;color:var(--dim)}
.you{border:2px solid var(--orange)}.you h2{color:#c9440f}.it{border:2px solid var(--blue)}.it h2{color:#1c66bd}
.md{font-family:"Plus Jakarta Sans","Anuphan",sans-serif;font-size:16.5px;line-height:1.65}.md>*+*{margin-top:14px}.md ul{padding-left:20px}.md li+li{margin-top:7px}
.md code{font-size:.84em;background:#f3efea;border-radius:5px;padding:2px 6px}
.card{display:flex;flex-direction:column}footer{margin-top:auto;padding-top:22px;font-size:17px;font-weight:600;color:var(--dim)}footer b{font-size:46px;line-height:1;font-weight:800;letter-spacing:-.03em;margin-right:12px}.you footer b{color:#c9440f}.it footer b{color:#1c66bd}
</style><p class="ask"><b>${t.you}</b><span>${rich(prompt)}</span></p><div class="pair">${side(t.a, t.as, read_[PROMPT], 'you', tax.sizes.reply_screen, t.ns)}${side(t.b, t.bs, kept[PROMPT], 'it', tax.sizes.reply_stored, t.n)}</div>` };
}

/** The median reply to one benchmark prompt from each side, word for word. */
function replies(lang) {
  const PROMPT = 4;
  const median = (arm) => ab.rows.filter((r) => r.arm === arm).map((r) => r.replies[PROMPT]).sort((a, b) => thai(a) - thai(b))[2];
  const without = median('baseline'), used = median('opennative');
  const prompt = read('benchmarks/session/prompts.txt').split('\n---\n')[PROMPT].split('\n')[0];
  const t = lang === 'en' ? { a: 'Without OpenNative', b: 'With OpenNative', n: 'Thai characters', ask: 'The request', all: 'fewer Thai characters in replies,<br>on average over the whole session' } : { a: 'ไม่ใช้ OpenNative', b: 'ใช้ OpenNative', n: 'ตัวอักษรไทย', ask: 'คำสั่ง', all: 'ตัวอักษรไทยในคำตอบลดลงเท่านี้<br>เมื่อเฉลี่ยทั้ง session' };
  const change = Math.round((1 - ab.summary.opennative.reply_thai_chars.mean / ab.summary.baseline.reply_thai_chars.mean) * 100);
  const side = (title, md, cls) => `<div class="card ${cls}"><header><h2>${title}</h2><span><b>${thai(md)}</b> ${t.n}</span></header><div class="md">${markdown(md)}</div></div>`;
  return { name: lang === 'en' ? 'reply' : 'reply-th', w: 1280, h: 860, fit: true, html: `<style>
body{padding:36px 40px 44px}.ask{display:flex;gap:16px;align-items:baseline;margin:0 4px 24px;font-size:18px;font-weight:600}.ask b{color:var(--dim);font-size:15px;white-space:nowrap}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:start}
.card{padding:26px 30px 30px}header{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid var(--line);padding-bottom:14px;margin-bottom:18px}
h2{font-size:23px;font-weight:800;letter-spacing:-.02em}header span{font-size:15px;font-weight:600;color:var(--dim)}header span b{font-size:25px;font-weight:800;color:var(--ink)}
.all{display:flex;align-items:center;gap:22px;margin:34px 8px 0;font-size:18px;line-height:1.5;font-weight:600;color:var(--dim)}.all b{font-size:66px;line-height:1;font-weight:800;letter-spacing:-.04em;color:#c9440f}
.on{border:2px solid var(--orange)}.on header span b,.on h2{color:#c9440f}
.md{font-family:"Anuphan",sans-serif;font-size:16.5px;line-height:1.65}.md>*+*{margin-top:14px}.md ul{padding-left:20px}.md li+li{margin-top:7px}
.md code{font-size:.84em;background:#f3efea;border-radius:5px;padding:2px 6px}.md table{border-collapse:collapse;width:100%;font-size:15px}.md td,.md th{border:1px solid var(--line);padding:7px 10px;text-align:left;vertical-align:top}
</style><p class="ask"><b>${t.ask}</b>${rich(prompt)}</p><div class="pair">${side(t.a, without, 'off')}<div>${side(t.b, used, 'on')}<p class="all"><b>−${change}%</b><span>${t.all}</span></p></div></div>` };
}

function compile(lang) {
  const cut = (f, from, lines) => { const s = read(f); return s.slice(s.indexOf(from)).split('\n').slice(0, lines).join('\n'); };
  const { compile_source: a, compile_build: b } = tax.sizes;
  const pane = (file, tag, n, body, cls) => `<div class="card ${cls}"><header><b class="mono">${file}</b><span>${tag}</span><em>${n.toLocaleString('en-US')} tokens</em></header><div class="src mono">${body.split('\n').filter(Boolean).map((l) => (l.startsWith('#') ? `<h3>${esc(l)}</h3>` : `<p>${rich(l)}</p>`)).join('')}</div></div>`;
  const t = lang === 'en' ? ['you edit this', 'the agent reads this'] : ['คุณแก้ไฟล์นี้', 'agent อ่านไฟล์นี้'];
  return { name: lang === 'en' ? 'compile' : 'compile-th', w: 860, h: 640, html: `<style>
.card{position:absolute;width:640px;padding:22px 26px;overflow:hidden}.th{left:36px;top:40px;height:320px}.en{right:36px;top:296px;height:304px;border:2px solid var(--blue)}
header{display:flex;align-items:baseline;gap:12px;font-size:19px;margin-bottom:14px}header span{font-size:15px;color:var(--dim);font-weight:600}header em{margin-left:auto;font-style:normal;font-weight:800;font-size:20px}
.th em{color:#c9440f}.en em{color:#1c66bd}h3{font-size:16px;margin-bottom:8px}.src p{font-size:14.5px;line-height:1.6;margin-bottom:7px;padding-left:18px;text-indent:-18px}.src code{color:#1c66bd}
</style>${pane('CLAUDE.th.md', t[0], a, cut('examples/compile/CLAUDE.th.md', '## เรื่องเงิน', 5), 'th')}${pane('CLAUDE.md', t[1], b, cut('examples/compile/CLAUDE.md', '## Money', 5), 'en')}` };
}

function taxReport() {
  const lines = read('assets/src/tax-example.txt').split('\n  tokens =')[0].trimEnd().split('\n'); // the table, without the notes below it
  const paint = (l) => esc(l).replace(/█+/g, '<b>$&</b>').replace(/^OPENNATIVE/, '<strong>$&</strong>');
  return { name: 'tax', w: 860, h: 640, html: `<style>
.term{position:absolute;inset:30px 26px;background:#14161c;color:#e9e6e1;border-radius:24px;box-shadow:0 18px 40px rgba(60,30,10,.18);padding:26px 28px}
.dots{display:flex;gap:9px;margin-bottom:34px}.dots i{width:13px;height:13px;border-radius:50%;background:#3a3e49}
.cmd{font-size:21px;margin-bottom:26px}.cmd b{color:#ff9357}pre{font-size:14px;line-height:2.35;white-space:pre-wrap}pre b{color:#ff7a3a;font-weight:400;letter-spacing:-.5px}pre strong{color:#ff9357}
</style><div class="term"><div class="dots"><i></i><i></i><i></i></div><p class="cmd mono"><b>&gt;</b> /opennative tax</p><pre>${lines.map(paint).join('\n')}</pre></div>` };
}

const pages = [banner('en'), banner('th'), post(), screen('en'), screen('th'), replies('en'), replies('th'), compile('en'), compile('th'), ...(existsSync(join(ROOT, 'assets/src/tax-example.txt')) ? [taxReport()] : [])];
const only = process.argv.slice(2);
const tmp = mkdtempSync(join(tmpdir(), 'opennative-img-'));
const chrome = (...args) => spawnSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(tmp, 'profile')}`, '--virtual-time-budget=8000', ...args], { encoding: 'utf8', timeout: 60000 });
for (const p of pages.filter((x) => !only.length || only.includes(x.name))) {
  const file = join(tmp, `${p.name}.html`), url = pathToFileURL(file).href;
  const page = (h) => `${BASE}<style>html,body{width:${p.w}px;height:${h}px}</style>${p.html}`.replace('<style>html', `<body class="${/^(banner|post)/.test(p.name) ? '' : 'sheet'}"><style>html`);
  let h = p.h;
  if (p.fit) {
    writeFileSync(file, `${page('auto').replace(/heightauto|height:autopx/, 'height:auto')}<script>document.fonts.ready.then(()=>{document.title=Math.ceil(document.body.getBoundingClientRect().height)})</script>`);
    h = Number(/<title>(\d+)<\/title>/.exec(chrome(`--window-size=${p.w},${p.h}`, '--dump-dom', url).stdout)?.[1]) || p.h;
  }
  writeFileSync(file, page(h));
  chrome(`--window-size=${p.w},${h}`, `--force-device-scale-factor=${p.scale || 1.5}`, `--screenshot=${join(ROOT, 'assets', `${p.name}.png`)}`, url);
  console.log(`${p.name}.png ${p.w * (p.scale || 1.5)}x${h * (p.scale || 1.5)}`);
}
rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
