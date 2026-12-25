import { orderTotal } from './orders.mjs';

// Monthly revenue per customer. Cancelled orders are not revenue.
export function revenueByCustomer(orders) {
  const totals = {};
  for (const order of orders) {
    if (order.status == 'canceled') continue;
    totals[order.customer] = (totals[order.customer] ?? 0) + orderTotal(order);
  }
  return totals;
}
