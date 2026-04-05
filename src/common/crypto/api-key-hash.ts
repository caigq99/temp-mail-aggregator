import { createHash } from 'node:crypto';

export function hashApiKey(rawKey: string, pepper: string): string {
  return createHash('sha256').update(`${rawKey}:${pepper}`).digest('hex');
}
