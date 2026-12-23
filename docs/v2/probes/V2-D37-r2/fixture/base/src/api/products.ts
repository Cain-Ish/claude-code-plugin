import type { Db } from '../db';
import { fail, ok, type Reply } from './http';

export async function getProduct(db: Db, id: string): Promise<Reply> {
  const p = await db.products.get(id);
  return p ? ok({ id: p.id, title: p.title, priceCents: p.priceCents }) : fail(404, 'product_not_found', 'This product does not exist.');
}
