import type { Product } from '../types';
import { toCsv } from './csv';

export function marketingExport(products: Product[]): { name: string; body: string } {
  const rows = products.map((p) => ({ id: p.id, title: p.title, stock: p.stock }));
  return { name: 'marketing.csv', body: toCsv(rows, ['id', 'title', 'stock']) };
}
