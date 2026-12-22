import { fullName } from './customers.mjs';

export function greeting(customer) {
  return `Hello ${fullName(customer)}, how can we help?`;
}
