import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const FILE = process.env.TODO_FILE ?? 'todos.json';
const load = () => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : []);
const save = (todos) => writeFileSync(FILE, JSON.stringify(todos));
const format = (todo, i) => `${i + 1}. [${todo.done ? 'x' : ' '}] ${todo.text}`;

const [command, ...args] = process.argv.slice(2);
const todos = load();

if (command === 'add') {
  todos.push({ text: args.join(' '), done: false });
  save(todos);
} else if (command === 'done') {
  todos[Number(args[0]) - 1].done = true;
  save(todos);
} else if (command === 'list') {
  todos.forEach((todo, i) => console.log(format(todo, i)));
} else {
  console.error(`Unknown command: ${command}`);
  process.exit(1);
}
