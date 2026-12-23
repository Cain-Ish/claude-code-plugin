// A customer: { id, firstName, lastName, city, email, joined }, where `joined` is a Date.

export function fullName(customer) {
  return `${customer.firstName} ${customer.lastName}`;
}

export function isNew(customer, now) {
  return now - customer.joined < 30 * 24 * 60 * 60 * 1000;
}
