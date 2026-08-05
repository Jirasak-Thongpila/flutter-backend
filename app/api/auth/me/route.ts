import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request: Request) {
  const authUser = await getAuthUser(request);

  if (!authUser) {
    return NextResponse.json(
      { error: 'Unauthorized. Please login.' },
      { status: 401 }
    );
  }

  try {
    const result = await query(
      'SELECT id, fname, lname, email, created_at FROM users WHERE id = $1',
      [authUser.userId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'User not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { user: result.rows[0] },
      { status: 200 }
    );
  } catch (error) {
    console.error('[API Error /api/auth/me]', error);
    // Fallback to JWT payload user if DB query fails
    return NextResponse.json(
      { user: authUser },
      { status: 200 }
    );
  }
}
