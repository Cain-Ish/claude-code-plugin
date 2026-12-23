import { GOLD_PERCENT } from './config';
import type { Customer } from './types';

export interface Coupon {
  code: string;
  percent: number;
}

const share = (totalCents: number, percent: number) => Math.round((totalCents * percent) / 100);

export function priceAfterDiscounts(totalCents: number, coupon: Coupon | null, customer: Customer): number {
  const fromCoupon = coupon ? share(totalCents, coupon.percent) : 0;
  const fromTier = customer.tier === 'gold' ? share(totalCents, GOLD_PERCENT) : 0;
  return totalCents - Math.max(fromCoupon, fromTier);
}
