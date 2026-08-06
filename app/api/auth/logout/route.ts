import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { query } from '@/lib/db';
import { logEvent } from '@/lib/logger';
import { getClientInfo, errorResponse } from '@/lib/utils';

export async function POST(request: Request) {
  try {
    const authUser = await getAuthUser(request);
    if (authUser) {
      // Revoke all previously issued tokens by bumping the version
      await query('UPDATE users SET token_version = token_version + 1 WHERE id = $1', [authUser.userId]);

      const { ipAddress, userAgent } = getClientInfo(request);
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
  } catch (error) {
    return errorResponse(error, 'Internal server error during logout.');
  }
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
