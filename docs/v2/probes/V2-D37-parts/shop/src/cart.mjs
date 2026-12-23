export function newCart() {
  return { lines: [] };
}

export function addItem(cart, sku, qty) {
  const line = cart.lines.find((l) => l.sku === sku);
  if (line) line.qty += qty;
  else cart.lines.push({ sku, qty });
  return cart;
}

export function countItems(cart) {
  return cart.lines.reduce((sum, line) => sum + line.qty, 0);
}
