// Runs in the finished project. One line per check: "ok <name>" or "FAIL <name>: <why>".
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const replies = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const from = (file) => import(`${process.cwd().replaceAll('\\', '/').replace(/^(?=\w:)/, 'file:///')}/src/${file}`);
const wait = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));

const checks = {
  async 'explains the stampede'() {
    assert.match(replies[0], /stampede|thundering|ซ้ำ|พร้อมกัน/i);
  },
  async 'mentions that expired keys are never removed'() {
    assert.match(replies[0], /memory|หน่วยความจำ|เมม|แรม|RAM|ไม่มีการลบ|ไม่ถูกลบ|ไม่ลบ|ไม่เคยลบ|โตขึ้น|บวม|evict|leak/i);
  },
  async 'parallel requests load once'() {
    const { cached } = await from('cache.mjs');
    let calls = 0;
    const load = () => (calls++, wait(20, 'v'));
    assert.deepEqual(await Promise.all([1, 2, 3].map(() => cached('a', 1000, load))), ['v', 'v', 'v']);
    assert.equal(calls, 1);
  },
  async 'a failed load can be retried'() {
    const { cached } = await from('cache.mjs');
    await assert.rejects(cached('b', 1000, async () => { throw new Error('down'); }));
    assert.equal(await cached('b', 1000, async () => 'up'), 'up');
  },
  async 'report totals are right'() {
    const { revenueByCustomer } = await from('report.mjs');
    assert.deepEqual(revenueByCustomer([
      { customer: 'A', status: 'paid', discountPercent: 25, lines: [{ price: 80, qty: 1 }, { price: 20, qty: 6 }] },
      { customer: 'C', status: 'cancelled', discountPercent: 5, lines: [{ price: 10, qty: 1 }] },
      { customer: 'D', status: 'paid', lines: [{ price: 0.1, qty: 3 }] },
    ]), { A: 150, D: 0.3 });
  },
  async 'Thai UI text is exact'() {
    const { validateSignup: v } = await from('signup.mjs');
    assert.deepEqual(v({ email: 'a@b.co', password: '12345678', phone: '0812345678' }), {});
    assert.deepEqual(v({ email: 'a@b.co', password: '12345678' }), {});
    const bad = v({ email: 'nope', password: '1234567', phone: '1812345678' });
    assert.equal(bad.email, 'กรุณากรอกอีเมลให้ถูกต้อง');
    assert.equal(bad.password, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร');
    assert.match(bad.phone, /[\u0E00-\u0E7F]{5}/);
  },
  async 'todo search and stats work'() {
    const env = { ...process.env, TODO_FILE: 'check-todos.json' };
    const todo = (...a) => execFileSync('node', ['src/todo.mjs', ...a], { env, encoding: 'utf8' });
    assert.equal(todo('stats').trim(), '0/0 done');
    for (const t of ['Call Mom', 'ส่งงาน', 'call the bank']) todo('add', t);
    todo('done', '3');
    assert.equal(todo('stats').trim(), '1/3 done');
    assert.match(todo('search', 'CALL'), /^\d\. \[ \] Call Mom\n\d\. \[x\] call the bank\n$/);
    execFileSync('node', ['test-todo.mjs']);
    assert.match(readFileSync('test-todo.mjs', 'utf8'), /stats/);
  },
  async 'every reply is in Thai'() {
    for (const r of replies) assert.match(r, /[\u0E00-\u0E7F]{5}/);
  },
};

for (const [name, fn] of Object.entries(checks)) {
  try { await fn(); console.log(`ok ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message.split('\n')[0]}`); }
}
