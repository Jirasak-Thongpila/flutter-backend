import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const AUTH_PATHS = ['/api/auth/login', '/api/auth/register'];

// Distributed rate limiter via Upstash Redis (HTTP-based, works on the edge and
// across all serverless instances). Falls back to an in-memory limiter when
// Upstash env vars are absent (e.g. local development).
const hasUpstash = !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);

const distributedLimiter = hasUpstash
  ? new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(100, '1 m'),
      prefix: 'rl:auth',
      analytics: false,
    })
  : null;

// In-memory fallback limiter (per-instance only; fine for dev, not for prod scale-out)
const MEMORY_WINDOW_MS = 60 * 1000;
const MEMORY_MAX_REQUESTS = 100;
const memoryLimitMap = new Map<string, { count: number; resetTime: number }>();

interface RateLimitResult {
  limited: boolean;
  retryAfter?: number;
  limit: number;
  remaining: number;
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  return forwarded ? forwarded.split(',')[0].trim() : realIp || '127.0.0.1';
}

async function checkRateLimit(request: NextRequest, pathname: string): Promise<RateLimitResult> {
  const identifier = `${pathname}:${getClientIp(request)}`;

  if (distributedLimiter) {
    const { success, limit, remaining, reset } = await distributedLimiter.limit(identifier);
    if (success) {
      return { limited: false, limit, remaining };
    }
    return {
      limited: true,
      limit,
      remaining: 0,
      retryAfter: Math.max(1, Math.ceil((reset - Date.now()) / 1000)),
    };
  }

  // In-memory fallback
  const now = Date.now();
  let record = memoryLimitMap.get(identifier);
  if (!record || now >= record.resetTime) {
    record = { count: 1, resetTime: now + MEMORY_WINDOW_MS };
    memoryLimitMap.set(identifier, record);
    return { limited: false, limit: MEMORY_MAX_REQUESTS, remaining: MEMORY_MAX_REQUESTS - 1 };
  }

  record.count += 1;
  const remaining = Math.max(0, MEMORY_MAX_REQUESTS - record.count);
  if (remaining === 0) {
    return {
      limited: true,
      limit: MEMORY_MAX_REQUESTS,
      remaining: 0,
      retryAfter: Math.ceil((record.resetTime - now) / 1000),
    };
  }
  return { limited: false, limit: MEMORY_MAX_REQUESTS, remaining };
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only apply to API routes
  if (!pathname.startsWith('/api')) {
    return NextResponse.next();
  }

  const origin = request.headers.get('origin') || '*';
  const allowedOriginsEnv = process.env.ALLOWED_ORIGINS;
  let allowedOrigin = '*';

  if (allowedOriginsEnv) {
    const origins = allowedOriginsEnv.split(',').map((o) => o.trim());
    allowedOrigin = origins.includes(origin) ? origin : origins[0] || '*';
  } else if (process.env.NODE_ENV === 'development') {
    // In development mode, allow the request's origin for local testing
    allowedOrigin = origin;
  }

  const corsHeaders = {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Key',
    'Access-Control-Max-Age': '86400',
  };

  // Handle preflight OPTIONS request globally
  if (request.method === 'OPTIONS') {
    return new NextResponse(null, {
      status: 204,
      headers: corsHeaders,
    });
  }

  // Apply Rate Limiting on sensitive Auth endpoints (login, register)
  if (AUTH_PATHS.includes(pathname)) {
    const result = await checkRateLimit(request, pathname);
    if (result.limited) {
      return NextResponse.json(
        { error: 'Too many authentication attempts. Please try again later.', retryAfter: result.retryAfter },
        {
          status: 429,
          headers: {
            ...corsHeaders,
            'Retry-After': String(result.retryAfter),
            'X-RateLimit-Limit': String(result.limit),
            'X-RateLimit-Remaining': String(result.remaining),
            'X-RateLimit-Reset': String(Math.ceil(Date.now() / 1000) + (result.retryAfter || 0)),
          },
        }
      );
    }
  }

  // Continue request processing and attach CORS headers to response
  const response = NextResponse.next();
  Object.entries(corsHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  return response;
}

export const config = {
  matcher: '/api/:path*',
};