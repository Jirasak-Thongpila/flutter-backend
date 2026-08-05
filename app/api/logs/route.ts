import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { query } from '@/lib/db';
import { logEvent } from '@/lib/logger';

/**
 * GET /api/logs
 * Fetches recent audit logs. Accessible by authenticated users or for debugging.
 * Optional Query Params: limit (default: 50), action
 */
export async function GET(request: Request) {
  try {
    const adminKey = request.headers.get('x-admin-key');
    const expectedAdminKey = process.env.ADMIN_KEY || 'admin1234';

    if (!adminKey || adminKey !== expectedAdminKey) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin passcode is required to view system logs.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50', 10);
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
      { error: error.message || 'Failed to fetch logs' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/logs
 * Submit a log entry from Flutter app or client side.
 */
export async function POST(request: Request) {
  try {
    const authUser = await getAuthUser(request);
    const body = await request.json();
    const { action, details } = body;

    if (!action) {
      return NextResponse.json({ error: 'Action is required' }, { status: 400 });
    }

    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    await logEvent({
      userId: authUser?.userId || null,
      action: action.trim(),
      details,
      ipAddress,
      userAgent,
    });

    return NextResponse.json({ message: 'Log recorded successfully' }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to record log' }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
