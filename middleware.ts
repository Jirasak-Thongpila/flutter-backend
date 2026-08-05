import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Simple in-memory rate limiter for serverless instance / single process
// Map<IP, { count: number, resetTime: number }>
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

// Clean up stale entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of rateLimitMap.entries()) {
    if (now > value.resetTime) {
      rateLimitMap.delete(key);
    }
  }
}, 5 * 60 * 1000);

export function middleware(request: NextRequest) {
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

  // Apply Rate Limiting specifically on sensitive Auth endpoints (login, register)
  if (pathname === '/api/auth/login' || pathname === '/api/auth/register') {
    const forwarded = request.headers.get('x-forwarded-for');
    const realIp = request.headers.get('x-real-ip');
    const ip = forwarded ? forwarded.split(',')[0].trim() : realIp || '127.0.0.1';

    const now = Date.now();
    const windowMs = 60 * 1000; // 1 minute window
    const maxRequests = 30; // Max 30 requests per minute per IP

    const key = `${pathname}:${ip}`;
    const record = rateLimitMap.get(key);

    if (record && now < record.resetTime) {
      record.count += 1;
      if (record.count > maxRequests) {
        const retryAfter = Math.ceil((record.resetTime - now) / 1000);
        return NextResponse.json(
          {
            error: 'Too many authentication attempts. Please try again later.',
            retryAfter,
          },
          {
            status: 429,
            headers: {
              ...corsHeaders,
              'Retry-After': String(retryAfter),
              'X-RateLimit-Limit': String(maxRequests),
              'X-RateLimit-Remaining': '0',
              'X-RateLimit-Reset': String(Math.ceil(record.resetTime / 1000)),
            },
          }
        );
      }
    } else {
      rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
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
