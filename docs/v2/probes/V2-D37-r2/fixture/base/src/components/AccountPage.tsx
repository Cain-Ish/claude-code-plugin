import { showTime } from '../lib/dates';
import type { Customer, Order } from '../types';
import { Avatar } from './Avatar';

export function AccountPage({ customer, orders }: { customer: Customer; orders: Order[] }) {
  return (
    <main>
      <Avatar customer={customer} />
      <h1>{customer.name}</h1>
      <ul>
        {orders.map((o) => (
          <li key={o.id}>{showTime(o.placedAt)}</li>
        ))}
      </ul>
    </main>
  );
}
