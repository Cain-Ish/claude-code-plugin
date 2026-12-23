import { personImageUrl } from '../lib/urls';
import type { Customer } from '../types';

export function Avatar({ customer }: { customer: Customer }) {
  if (!customer.avatarFile) return <span className="avatar">{customer.name.slice(0, 1)}</span>;
  return <img className="avatar" src={personImageUrl(customer.avatarFile)} alt={customer.name} />;
}
