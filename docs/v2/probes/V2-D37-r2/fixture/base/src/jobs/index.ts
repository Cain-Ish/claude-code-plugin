import type { Db } from '../db';
import { cleanSessions } from './cleanup';

export async function runNightly(db: Db): Promise<void> {
  await cleanSessions(db);
}
