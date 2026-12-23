import type { Db } from '../db';
import { now } from '../lib/dates';
import { log } from '../lib/log';

export async function cleanSessions(db: Db): Promise<number> {
  const expired = (await db.sessions.list()).filter((s) => s.expiresAt < now());
  for (const s of expired) await db.sessions.remove(s.id);
  log('cleanup.sessions', { removed: expired.length });
  return expired.length;
}
