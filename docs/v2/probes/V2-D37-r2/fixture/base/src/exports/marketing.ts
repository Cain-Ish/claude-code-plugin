import type { Product } from '../types';

export function marketingExport(products: Product[]): { name: string; body: string } {
  const rows = products.map((p) => ({ id: p.id, title: p.title, stock: p.stock }));
  return { name: 'marketing.json', body: JSON.stringify(rows, null, 2) };
}
