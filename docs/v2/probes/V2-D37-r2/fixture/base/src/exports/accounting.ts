import type { Order } from '../types';
import { toCsv } from './csv';

export function accountingExport(orders: Order[]): { name: string; body: string } {
  const rows = orders.map((o) => ({ order: o.id, placedAt: o.placedAt, totalCents: o.totalCents }));
  return { name: 'accounting.csv', body: toCsv(rows, ['order', 'placedAt', 'totalCents']) };
}
