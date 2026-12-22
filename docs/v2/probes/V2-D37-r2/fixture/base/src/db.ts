import type { Customer, Order, Product } from './types';

export interface Table<T> {
  get(id: string): Promise<T | null>;
  list(where?: Partial<T>, options?: { after?: string; limit?: number }): Promise<T[]>;
  insert(row: T): Promise<T>;
  update(id: string, change: Partial<T>): Promise<T>;
  remove(id: string): Promise<void>;
}

export interface Session {
  id: string;
  customerId: string;
  expiresAt: string;
}

export interface Db {
  customers: Table<Customer>;
  orders: Table<Order>;
  products: Table<Product>;
  sessions: Table<Session>;
}
