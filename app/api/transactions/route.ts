import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { query } from '@/lib/db';
import { logEvent } from '@/lib/logger';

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

    const sql = `SELECT id, user_id, type, amount, category, description, date::text as date, created_at, updated_at
                 FROM transactions ${whereClause} ORDER BY date DESC, created_at DESC`;

    const summarySql = `SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense
       FROM transactions ${whereClause}`;

    const [result, summaryResult] = await Promise.all([
      query(sql, params),
      query(summarySql, params),
    ]);

    const totalIncome = parseFloat(summaryResult.rows[0].total_income);
    const totalExpense = parseFloat(summaryResult.rows[0].total_expense);
    const balance = totalIncome - totalExpense;

    return NextResponse.json(
      {
        summary: {
          totalIncome,
          totalExpense,
          balance,
        },
        transactions: result.rows,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch transactions' },
      { status: 500 }
    );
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
    const { type, amount, category, description, date } = body;

    // Validation
    if (!type || !['income', 'expense'].includes(type)) {
      return NextResponse.json(
        { error: "Invalid or missing transaction type. Must be 'income' or 'expense'." },
        { status: 400 }
      );
    }

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { error: 'Amount must be a positive number.' },
        { status: 400 }
      );
    }

    if (!category || !category.trim()) {
      return NextResponse.json(
        { error: 'Category is required.' },
        { status: 400 }
      );
    }

    const transactionDate = date && !isNaN(Date.parse(date)) ? date : new Date().toISOString().split('T')[0];

    const result = await query(
      `INSERT INTO transactions (user_id, type, amount, category, description, date)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, user_id, type, amount, category, description, date::text as date, created_at`,
      [authUser.userId, type, numericAmount, category.trim(), description ? description.trim() : '', transactionDate]
    );

    const newTx = result.rows[0];

    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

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
  } catch (error: any) {
    console.error('Error creating transaction:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create transaction' },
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

