import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { query } from './db';

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('FATAL: JWT_SECRET environment variable is missing. Please set JWT_SECRET in your environment.');
}

const SECRET_KEY: string = JWT_SECRET;

export interface TokenPayload {
  userId: string;
  email: string;
  /** Token generation version; bumped on logout to revoke existing tokens. */
  version: number;
}

/**
 * Generates a JWT token for the user payload.
 */
export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, SECRET_KEY, { expiresIn: '7d' });
}

/**
 * Verifies and decodes a JWT token.
 */
export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, SECRET_KEY) as unknown as TokenPayload;
  } catch (error) {
    return null;
  }
}

/**
 * Validates that the token's version matches the stored one, so tokens issued
 * before a logout no longer work. Falls back to accepting the token only when
 * the check cannot run (e.g. missing token_version column during migration).
 */
async function tokenVersionValid(payload: TokenPayload): Promise<boolean> {
  try {
    const result = await query<{ token_version?: number | null }>('SELECT token_version FROM users WHERE id = $1', [payload.userId]);
    if (result.rows.length === 0) return false;
    const dbVersion = result.rows[0].token_version;
    if (dbVersion === null || dbVersion === undefined) return true; // column missing -> allow
    return Number(dbVersion) === (payload.version || 0);
  } catch (error: any) {
    const errMsg = String(error?.message || '').toLowerCase();
    if (errMsg.includes('column') && errMsg.includes('token_version')) {
      return true;
    }
    console.warn('[Auth Warning] Database error during token version check:', error);
    return false;
  }
}

/**
 * Extracts and verifies the current user session from request headers or cookies.
 */
export async function getAuthUser(req?: Request): Promise<TokenPayload | null> {
  // 1. Try Authorization Bearer Header (for Flutter / mobile apps)
  if (req) {
    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
      const token = authHeader.substring(7).trim();
      const verified = verifyToken(token);
      if (verified && (await tokenVersionValid(verified))) return verified;
    }
  }

  // 2. Try HTTP Cookie (fallback)
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (token) {
      const verified = verifyToken(token);
      if (verified && (await tokenVersionValid(verified))) return verified;
    }
  } catch (error) {
    // cookies() may fail outside request context
  }

  return null;
}
