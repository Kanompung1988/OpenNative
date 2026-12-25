import assert from 'node:assert/strict';
import { revenueByCustomer } from './src/report.mjs';

const orders = [
  { customer: 'A', status: 'paid', lines: [{ price: 100, qty: 2 }] },
  { customer: 'A', status: 'paid', discountPercent: 10, lines: [{ price: 250, qty: 2 }] },
  { customer: 'B', status: 'cancelled', lines: [{ price: 999, qty: 1 }] },
];
assert.deepEqual(revenueByCustomer(orders), { A: 650 });
console.log('ok');
