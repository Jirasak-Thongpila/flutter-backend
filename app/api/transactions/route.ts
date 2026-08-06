import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { query } from '@/lib/db';
import { logEvent } from '@/lib/logger';
import { getClientInfo, validateTransactionPayload, errorResponse } from '@/lib/utils';

/**
 * GET /api/transactions
 * Fetches transactions list for the authenticated user and calculates summary totals.
 * Optional query params: type (income|expense), startDate, endDate, category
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

    const combinedSql = `
      WITH filtered AS (
        SELECT id, user_id, type, amount, category, description, date::text as date, created_at, updated_at
        FROM transactions ${whereClause}
      )
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense,
        COALESCE(json_agg(f ORDER BY f.date DESC, f.created_at DESC) FILTER (WHERE f.id IS NOT NULL), '[]'::json) AS transactions
      FROM filtered f;
    `;

    const result = await query(combinedSql, params);
    const row = result.rows[0] || {};
    const totalIncome = parseFloat(row.total_income || 0);
    const totalExpense = parseFloat(row.total_expense || 0);
    const balance = totalIncome - totalExpense;
    const transactions = row.transactions || [];

    return NextResponse.json(
      {
        summary: {
          totalIncome,
          totalExpense,
          balance,
        },
        transactions,
      },
      { status: 200 }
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
