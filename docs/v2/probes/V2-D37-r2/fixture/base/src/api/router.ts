import type { Db } from '../db';
import type { Reply } from './http';
import { getOrder } from './orders';
import { getProduct } from './products';

type Handler = (db: Db, params: Record<string, string>) => Promise<Reply>;

export const routes: Record<string, Handler> = {
  'GET /orders/:id': (db, p) => getOrder(db, p.id),
  'GET /products/:id': (db, p) => getProduct(db, p.id),
};
