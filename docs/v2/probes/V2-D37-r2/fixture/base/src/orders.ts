import { cartTotal } from './cart';
import { priceAfterDiscounts, type Coupon } from './discounts';
import type { Db } from './db';
import { now } from './lib/dates';
import { log } from './lib/log';
import type { CartLine, Customer, Order } from './types';

export async function placeOrder(db: Db, customer: Customer, lines: CartLine[], coupon: Coupon | null): Promise<Order> {
  const order: Order = {
    id: crypto.randomUUID(),
    customerId: customer.id,
    lines,
    totalCents: priceAfterDiscounts(cartTotal(lines), coupon, customer),
    placedAt: now(),
  };
  await db.orders.insert(order);
  log('order.placed', { orderId: order.id, totalCents: order.totalCents });
  return order;
}
