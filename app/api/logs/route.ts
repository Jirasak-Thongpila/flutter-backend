import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getAuthUser } from '@/lib/auth';
import { query } from '@/lib/db';
import { logEvent } from '@/lib/logger';

function safeCompare(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch (e) {
    return false;
  }
}

/**
 * GET /api/logs
 * Fetches recent audit logs. Requires Admin Key.
 */
export async function GET(request: Request) {
  try {
    const adminKey = request.headers.get('x-admin-key');
    const expectedAdminKey = process.env.ADMIN_KEY || 'admin1234';

    if (!adminKey || !safeCompare(adminKey, expectedAdminKey)) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin passcode is required to view system logs.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const rawLimit = parseInt(searchParams.get('limit') || '50', 10);
    const limit = Math.min(Math.max(1, isNaN(rawLimit) ? 50 : rawLimit), 200);
    const action = searchParams.get('action');

    let sql = `
      SELECT l.id, l.user_id, u.email as user_email, u.fname, u.lname, l.action, l.details, l.ip_address, l.user_agent, l.created_at
      FROM audit_logs l
      LEFT JOIN users u ON l.user_id = u.id
    `;
    const params: any[] = [];

    if (action) {
      params.push(action);
      sql += ` WHERE l.action ILIKE $${params.length}`;
    }

    sql += ` ORDER BY l.created_at DESC LIMIT $${params.length + 1}`;
    params.push(limit);

    const result = await query(sql, params);

    return NextResponse.json(
      {
        total: result.rows.length,
        logs: result.rows.map((row: any) => {
          let parsedDetails = row.details;
          try {
            if (row.details && typeof row.details === 'string' && (row.details.startsWith('{') || row.details.startsWith('['))) {
              parsedDetails = JSON.parse(row.details);
            }
          } catch (e) {
            // Keep original string if not valid JSON
          }
          return {
            ...row,
            details: parsedDetails,
          };
        }),
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error fetching logs:', error);
    return NextResponse.json(
      { error: 'Internal server error while fetching logs.' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/logs
 * Submit a log entry. Requires Auth user or Admin Key.
 */
export async function POST(request: Request) {
  try {
    const authUser = await getAuthUser(request);
    const adminKey = request.headers.get('x-admin-key');
    const expectedAdminKey = process.env.ADMIN_KEY || 'admin1234';

    // Must be logged in or have valid admin key
    if (!authUser && (!adminKey || !safeCompare(adminKey, expectedAdminKey))) {
      return NextResponse.json(
        { error: 'Unauthorized: Login or Admin key is required to submit logs.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { action, details } = body;

    if (!action || typeof action !== 'string') {
      return NextResponse.json({ error: 'Action is required' }, { status: 400 });
    }

    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    await logEvent({
      userId: authUser?.userId || null,
      action: action.trim().slice(0, 100),
      details,
      ipAddress,
      userAgent,
    });

    return NextResponse.json({ message: 'Log recorded successfully' }, { status: 201 });
  } catch (error: any) {
    console.error('Error recording log:', error);
    return NextResponse.json({ error: 'Failed to record log.' }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Key',
    },
  });
}
