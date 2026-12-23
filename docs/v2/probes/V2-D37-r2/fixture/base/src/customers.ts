import type { Db } from './db';
import { now } from './lib/dates';
import { log } from './lib/log';
import type { Customer } from './types';

export async function closeAccount(db: Db, id: string): Promise<void> {
  await db.customers.update(id, { deletedAt: now() });
  log('customer.closed', { customerId: id });
}

export async function moveCustomer(db: Db, customer: Customer, street: string, city: string): Promise<Customer> {
  return db.customers.update(customer.id, { street, city });
}
