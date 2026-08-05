import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { logEvent } from '@/lib/logger';

export async function POST(request: Request) {
  const authUser = await getAuthUser(request);
  if (authUser) {
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';
    await logEvent({
      userId: authUser.userId,
      action: 'USER_LOGOUT',
      details: { email: authUser.email },
      ipAddress,
      userAgent,
    });
  }

  const response = NextResponse.json(
    { message: 'Logout successful' },
    { status: 200 }
  );

  // Clear cookie
  response.cookies.set({
    name: 'token',
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  return response;
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

export async function GET() {
  return NextResponse.json(
    {
      error: 'Method Not Allowed',
      message: 'Please send a POST request to /api/auth/logout',
    },
    { status: 405 }
  );
}

