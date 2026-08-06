import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { signToken } from '@/lib/auth';
import { logEvent } from '@/lib/logger';
import { getClientInfo, errorResponse } from '@/lib/utils';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    // Query user by email from Neon DB
    const result = await query(
      'SELECT id, fname, lname, email, password_hash, token_version FROM users WHERE email = $1',
      [cleanEmail]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const user = result.rows[0];

    // Verify password match
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    // Generate JWT token
    const token = signToken({
      userId: user.id,
      email: user.email,
      version: Number(user.token_version || 0),
    });

    const { ipAddress, userAgent } = getClientInfo(request);

    // Log login event
    await logEvent({
      userId: user.id,
      action: 'USER_LOGIN',
      details: { email: user.email },
      ipAddress,
      userAgent,
    });

    const response = NextResponse.json(
      {
        message: 'Login successful',
        token,
        user: {
          id: user.id,
          fname: user.fname,
          lname: user.lname,
          email: user.email,
        },
      },
      { status: 200 }
    );

    // Set HTTP-Only Cookie
    response.cookies.set({
      name: 'token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
    });

    return response;
  } catch (error) {
    return errorResponse(error, 'Internal server error during login.');
  }
}

export async function GET() {
  return NextResponse.json(
    {
      error: 'Method Not Allowed',
      message: 'Please send a POST request to /api/auth/login with JSON body: { email, password }',
    },
    { status: 405 }
  );
}
