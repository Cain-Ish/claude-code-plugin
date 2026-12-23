// An order: { id, customerId, lines, placed, status }, where `placed` is a Date.

export function openOrder(id, customerId, cart, placed) {
  return { id, customerId, lines: cart.lines, placed, status: 'open' };
}

export function cancelOrder(order) {
  order.status = 'cancelled';
  return order;
}
