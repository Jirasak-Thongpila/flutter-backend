import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('FATAL: JWT_SECRET environment variable is required in production.');
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key-only-change-in-prod';

export interface TokenPayload {
  userId: string;
  email: string;
  fname: string;
  lname: string;
}

/**
 * Generates a JWT token for the user payload.
 */
export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

/**
 * Verifies and decodes a JWT token.
 */
export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch (error) {
    return null;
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
      if (verified) return verified;
    }
  }

  // 2. Try HTTP Cookie (fallback)
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (token) {
      return verifyToken(token);
    }
  } catch (error) {
    // cookies() may fail outside request context
  }

  return null;
}


