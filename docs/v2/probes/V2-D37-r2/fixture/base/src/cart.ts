import { MAX_PER_ITEM } from './config';
import type { CartLine, Product } from './types';

export function addToCart(lines: CartLine[], product: Product, quantity: number): CartLine[] {
  const existing = lines.find((l) => l.product.id === product.id);
  const wanted = Math.min((existing?.quantity ?? 0) + quantity, MAX_PER_ITEM, product.stock);
  const rest = lines.filter((l) => l.product.id !== product.id);
  return wanted > 0 ? [...rest, { product, quantity: wanted }] : rest;
}

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.product.priceCents * l.quantity, 0);
}
