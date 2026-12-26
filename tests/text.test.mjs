import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asks, foreign, invented, leftover, loose, lost, mark, protect, questions, share, splitter } from '../skills/opennative/scripts/text.mjs';

test('share tells a translation from a text that was left alone', () => {
  assert.ok(share('แก้ `cart.js` แล้ว ตอนนี้ test ผ่านหมด', 'th') > 0.6);
  assert.equal(share('Fixed `cart.js`. All tests pass now.', 'th'), 0);
  assert.equal(share('Fixed `ห้องว่าง` in the label', 'th'), 0, 'code does not count');
  assert.ok(share('Đã sửa lỗi trong giỏ hàng rồi', 'vi') > 0.6);
});

test('lost finds what a translation dropped or changed', () => {
  const english = 'Line 6 of `cart.js` calls getTotal(). See https://example.com/docs, 8 of 9 tests pass.';
  assert.deepEqual(lost(english, 'บรรทัด 6 ของ `cart.js` เรียก getTotal() ดู https://example.com/docs test ผ่าน 8 จาก 9'), []);
  assert.deepEqual(lost(english, 'บรรทัด ๖ ของ `cart.js` เรียก getTotal() ดู https://example.com/docs test ผ่าน ๘ จาก ๙'), [], 'Thai digits are the same number');
  assert.deepEqual(lost('It works in base 10.', 'ทำงานในระบบเลขฐานสิบ'), [], 'a base is written in words');
  assert.deepEqual(lost(english, 'บรรทัด 7 ของ `cart.ts` เรียก getTotal() ดู https://example.com/docs test ผ่าน 8 จาก 9'), ['`cart.js`', '6']);
});

test('invented finds stray words, not the terms a translation keeps', () => {
  const english = 'The tests now cover caching, and the price moves into a fourth, unnamed column.';
  assert.deepEqual(invented(english, 'test ครอบคลุมเรื่อง cache แล้ว และราคาไปอยู่ใน column ที่สี่'), []);
  assert.deepEqual(invented(english, 'ราคาไปอยู่ในคอลัมน์ที่neymที่ไม่มีชื่อ'), ['neym']);
  assert.deepEqual(invented(english, 'Giá chuyển sang cột thứ tư không có tên, và được kiểm thử'), [], 'Vietnamese is written in Latin letters');
});

test('foreign finds data in another script that a translation changed', () => {
  const english = 'The room `ห้องใหญ่` prints as ห้องใหญ่ | ชั้น 3, not Große Halle.';
  assert.deepEqual(foreign(english, '部屋 `ห้องใหญ่` は ห้องใหญ่ | ชั้น 3 と出ます'), []);
  assert.deepEqual(foreign(english, '部屋 `ห้องใหญ่` は 大会議室 | 3階 と出ます'), ['ชั้น']);
});

test('mark gives a Thai question its mark back, and leaves everything else alone', () => {
  assert.equal(mark('Should I fix it next? Two bugs are open.', 'ให้แก้ต่อเลยไหม ยังเหลือบั๊ก 2 จุด', 'th'), 'ให้แก้ต่อเลยไหม? ยังเหลือบั๊ก 2 จุด');
  assert.equal(mark('**Ready?** Yes.', '**พร้อมหรือยัง** พร้อมแล้ว', 'th'), '**พร้อมหรือยัง?** พร้อมแล้ว');
  assert.equal(mark('It checks whether it is open.', 'ตรวจว่าเปิดอยู่หรือไม่', 'th'), 'ตรวจว่าเปิดอยู่หรือไม่');
  assert.equal(mark('Should I fix `a.js`?', 'ให้ถามกลับว่าจะแก้ `a.js` เลยไหม', 'th'), 'ให้ถามกลับว่าจะแก้ `a.js` เลยไหม', 'a reported question is no question');
  assert.equal(mark('Fix it? Ship it.', 'แก้เลยไหม ปล่อยเลยไหม', 'th'), 'แก้เลยไหม ปล่อยเลยไหม', 'two candidates for one mark');
  assert.equal(asks('ทำไมส่ง `now` เข้ามา เพราะทดสอบง่าย', 'th'), 1);
});

test('leftover finds a phrase that stayed in English, not terms, code or quotes', () => {
  const english = '**A failed load makes the stampede worse.** Set `max age` and run "npm run build and then git commit it".';
  assert.equal(leftover(english, '**A failed load makes the stampede worse.** ตั้งค่า `max age`'), 'A failed load makes the stampede worse');
  assert.equal(leftover(english, 'โหลดพลาดทำให้ stampede แย่ลง ตั้งค่า `max age` แล้วรัน "npm run build and then git commit it"'), '');
});

test('questions counts the marks of every script, outside code', () => {
  assert.equal(questions('Should I fix it? The check is `a ? b : c`.'), 1);
  assert.equal(questions('แก้เลยไหม? หรือรอก่อน?'), 2);
  assert.equal(questions('修正しますか？'), 1);
});

test('the splitter gives back the reply it was fed, in parts that can stand alone', () => {
  const reply = `Intro.\n\n\`\`\`py\na = 1\n\nb = 2\n\`\`\`\nAfter.\n\n${Array.from({ length: 40 }, (_, i) => `${i + 1}. An item that says something about line ${i}.`).join('\n')}\n\nThe end`;
  for (const size of [1, 7, 1000]) {
    const cut = splitter(), parts = [];
    for (let i = 0; i < reply.length; i += size) parts.push(...cut.push(reply.slice(i, i + size)));
    parts.push(...cut.flush());
    assert.equal(parts.join(''), reply);
    assert.ok(parts.includes('```py\na = 1\n\nb = 2\n```\n'), 'a code block stays whole');
    assert.ok(parts.length > 6, 'a long list is cut between items');
  }
});

test('protect keeps code away from the translator and puts it back', () => {
  const prompt = 'error นี้คืออะไร\n```\nTypeError: x\n```\nดูที่ <ide_selection>ข้อความ</ide_selection>';
  const { bare, restore } = protect(prompt);
  assert.equal(bare, 'error นี้คืออะไร\n[[1]]\nดูที่ [[2]]');
  assert.equal(restore(bare), prompt);
  assert.equal(restore('What is $& in [[1]] and [[9]]?'), 'What is $& in ```\nTypeError: x\n``` and [[9]]?');
});

test('loose refuses English that changed what the person asked', () => {
  const ok = (typed, english) => assert.equal(loose(typed, english, 'th'), '');
  const refused = (typed, english, why) => assert.match(loose(typed, english, 'th'), why);
  ok('ขอ 1 ประโยคพอ', 'One sentence is enough.');
  ok('ลบ 12 แถวใน users.csv', 'Delete 12 rows in users.csv');
  ok('ที่บอกว่า "การจองชนกัน" คืออะไร', 'What does "การจองชนกัน" mean?');
  refused('ลบ 12 แถวใน users.csv', 'Delete twelve rows in users.csv', /exactly: 12/);
  refused('เปลี่ยนปุ่ม "ยืนยัน"', 'Change the "Confirm" button', /exactly: ยืนยัน/);
  refused('ดูโค้ดนี้\n[[1]]', 'Look at this code [[1]]', /same lines/);
  refused('คืออะไร', 'It is a function that adds up the prices of all the items in the cart and returns the total.', /besides the translation/);
  refused('ช่วยดูหน่อย', 'ช่วยดูหน่อย', /not in English/);
});
