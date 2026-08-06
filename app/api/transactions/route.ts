import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { query } from '@/lib/db';
import { logEvent } from '@/lib/logger';
import { getClientInfo, validateTransactionPayload, errorResponse, isValidDateString } from '@/lib/utils';

/**
 * GET /api/transactions
 * Fetches transactions list for the authenticated user and calculates summary totals.
 * Optional query params: type (income|expense), startDate, endDate, category, page, limit
 */
export async function GET(request: Request) {
  const authUser = await getAuthUser(request);
  if (!authUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const category = searchParams.get('category');

    if ((startDate && !isValidDateString(startDate)) || (endDate && !isValidDateString(endDate))) {
      return NextResponse.json(
        { error: 'Invalid date format. Use YYYY-MM-DD for startDate/endDate.' },
        { status: 400 }
      );
    }
    // Pagination parameters
    const rawPage = parseInt(searchParams.get('page') || '1', 10);
    const rawLimit = parseInt(searchParams.get('limit') || '50', 10);
    const page = Math.max(1, isNaN(rawPage) ? 1 : rawPage);
    const limit = Math.min(Math.max(1, isNaN(rawLimit) ? 50 : rawLimit), 200);
    const offset = (page - 1) * limit;

    let whereClause = `WHERE user_id = $1`;
    const params: any[] = [authUser.userId];

    if (type && (type === 'income' || type === 'expense')) {
      params.push(type);
      whereClause += ` AND type = $${params.length}`;
    }

    if (startDate) {
      params.push(startDate);
      whereClause += ` AND date >= $${params.length}`;
    }

    if (endDate) {
      params.push(endDate);
      whereClause += ` AND date <= $${params.length}`;
    }

    if (category) {
      params.push(`%${category}%`);
      whereClause += ` AND category ILIKE $${params.length}`;
    }

    const limitParamIndex = params.length + 1;
    const offsetParamIndex = params.length + 2;
    params.push(limit, offset);

    const combinedSql = `
      WITH filtered AS (
        SELECT id, user_id, type, amount, category, description, date::text as date, created_at, updated_at
        FROM transactions ${whereClause}
      ),
      summary AS (
        SELECT
          COUNT(*)::integer AS total_items,
          COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
          COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense
        FROM filtered
      ),
      paginated AS (
        SELECT *
        FROM filtered
        ORDER BY date DESC, created_at DESC
        LIMIT $${limitParamIndex} OFFSET $${offsetParamIndex}
      )
      SELECT
        s.total_items,
        s.total_income,
        s.total_expense,
        COALESCE(json_agg(p ORDER BY p.date DESC, p.created_at DESC) FILTER (WHERE p.id IS NOT NULL), '[]'::json) AS transactions
      FROM summary s
      LEFT JOIN paginated p ON TRUE
      GROUP BY s.total_items, s.total_income, s.total_expense;
    `;

    const result = await query(combinedSql, params);
    const row = result.rows[0] || {};
    const totalItems = parseInt(row.total_items || 0, 10);
    const totalIncome = parseFloat(row.total_income || 0);
    const totalExpense = parseFloat(row.total_expense || 0);
    const balance = totalIncome - totalExpense;
    const transactions = row.transactions || [];
    const totalPages = Math.ceil(totalItems / limit) || 1;

    return NextResponse.json(
      {
        summary: {
          totalIncome,
          totalExpense,
          balance,
        },
        pagination: {
          page,
          limit,
          totalItems,
          totalPages,
        },
        transactions,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    return errorResponse(error, 'Failed to fetch transactions');
  }
}

/**
 * POST /api/transactions
 * Creates a new daily income or expense record.
 */
export async function POST(request: Request) {
  const authUser = await getAuthUser(request);
  if (!authUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const validation = validateTransactionPayload(body);

    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        { error: validation.error || 'Invalid payload' },
        { status: 400 }
      );
    }

    const { type, amount, category, description, date } = validation.data;

    const result = await query(
      `INSERT INTO transactions (user_id, type, amount, category, description, date)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, user_id, type, amount, category, description, date::text as date, created_at`,
      [authUser.userId, type, amount, category, description, date]
    );

    const newTx = result.rows[0];
    const { ipAddress, userAgent } = getClientInfo(request);

    // Log transaction creation
    await logEvent({
      userId: authUser.userId,
      action: 'CREATE_TRANSACTION',
      details: {
        transactionId: newTx.id,
        type: newTx.type,
        amount: newTx.amount,
        category: newTx.category,
        description: newTx.description,
        date: newTx.date,
      },
      ipAddress,
      userAgent,
    });

    return NextResponse.json(
      {
        message: 'Transaction created successfully',
        transaction: newTx,
      },
      { status: 201 }
    );
  } catch (error) {
    return errorResponse(error, 'Failed to create transaction');
  }
}
