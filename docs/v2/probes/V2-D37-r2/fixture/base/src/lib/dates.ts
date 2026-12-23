import { SHOP_TIME_ZONE } from '../config';

export const now = () => new Date().toISOString();

export const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

export const showTime = (iso: string) =>
  new Date(iso).toLocaleString('de-DE', { timeZone: SHOP_TIME_ZONE, dateStyle: 'medium', timeStyle: 'short' });
