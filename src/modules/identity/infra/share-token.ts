import { createHash, randomBytes } from 'node:crypto';
import type { ShareTokenMaker } from '../application/share-links';

// The secret of a share link: 32 random bytes from the operating system, written as 43 characters (base64url), and its
// sha-256 in hex, which is all the database keeps. The database hashes the token it receives in the same way (0033), so the
// two agree; the token itself is never stored.

export const hashShareToken = (token: string): string => createHash('sha256').update(token, 'utf8').digest('hex');

export const shareTokenMaker: ShareTokenMaker = {
  make() {
    const token = randomBytes(32).toString('base64url');
    return { token, hash: hashShareToken(token) };
  },
};
