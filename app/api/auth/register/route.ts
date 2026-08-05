import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { signToken } from '@/lib/auth';
import { logEvent } from '@/lib/logger';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { fname, lname, email, password } = body;

    // Validate required fields
    if (!fname || !lname || !email || !password) {
      return NextResponse.json(
        { error: 'All fields (fname, lname, email, password) are required.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanFname = fname.trim();
    const cleanLname = lname.trim();

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await query(
      'SELECT id FROM users WHERE email = $1',
      [cleanEmail]
    );

    if (existingUser.rows.length > 0) {
      return NextResponse.json(
        { error: 'An account with this email address already exists.' },
        { status: 409 }
      );
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Insert new user into Neon DB
    const result = await query(
      `INSERT INTO users (fname, lname, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, fname, lname, email, created_at`,
      [cleanFname, cleanLname, cleanEmail, passwordHash]
    );

    const newUser = result.rows[0];

    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    // Log registration event
    await logEvent({
      userId: newUser.id,
      action: 'USER_REGISTER',
      details: { email: newUser.email, fname: newUser.fname, lname: newUser.lname },
      ipAddress,
      userAgent,
    });

    // Generate JWT token
    const token = signToken({
      userId: newUser.id,
      email: newUser.email,
      fname: newUser.fname,
      lname: newUser.lname,
    });

    const response = NextResponse.json(
      {
        message: 'User registered successfully',
        token,
        user: {
          id: newUser.id,
          fname: newUser.fname,
          lname: newUser.lname,
          email: newUser.email,
        },
      },
      { status: 201 }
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
  } catch (error: any) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error during registration.' },
      { status: 500 }
    );
  }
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
      message: 'Please send a POST request to /api/auth/register with JSON body: { fname, lname, email, password }',
    },
    { status: 405 }
  );
}

