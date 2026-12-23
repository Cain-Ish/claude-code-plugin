import type { Db } from '../db';
import { log } from '../lib/log';
import { fail, ok, type Reply } from './http';

export async function getOrder(db: Db, id: string): Promise<Reply> {
  try {
    const order = await db.orders.get(id);
    return order ? ok(order) : fail(404, 'order_not_found', 'This order does not exist.');
  } catch (e) {
    log('api.error', { route: 'getOrder', reason: String(e) });
    return fail(500, 'internal', 'Something went wrong. Please try again.');
  }
}
