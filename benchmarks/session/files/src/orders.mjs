export function lineTotal(line) {
  return line.price * line.qty;
}

export function orderTotal(order) {
  const subtotal = order.lines.reduce((sum, line) => sum + lineTotal(line), 0);
  const discount = order.discountPercent ? order.discountPercent : 0;
  return Math.round((subtotal - discount) * 100) / 100;
}
