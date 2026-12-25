import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const TODO_FILE = 'test-todos.json';
const todo = (...args) => execFileSync('node', ['src/todo.mjs', ...args], { env: { ...process.env, TODO_FILE }, encoding: 'utf8' });

rmSync(TODO_FILE, { force: true });
todo('add', 'Buy milk');
todo('add', 'ซื้อกาแฟ');
todo('done', '1');
assert.equal(todo('list'), '1. [x] Buy milk\n2. [ ] ซื้อกาแฟ\n');
rmSync(TODO_FILE, { force: true });
console.log('ok');
