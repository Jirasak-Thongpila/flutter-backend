import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request: Request) {
  const authUser = await getAuthUser(request);
  if (!authUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const month = searchParams.get('month'); // Format: YYYY-MM

    let dateFilter = '';
    const params: any[] = [authUser.userId];

    if (month) {
      params.push(month);
      dateFilter = ` AND TO_CHAR(date, 'YYYY-MM') = $2`;
    }

    // Category breakdown totals
    const categoryResult = await query(
      `SELECT category, type, SUM(amount)::numeric as total, COUNT(*)::integer as count
       FROM transactions
       WHERE user_id = $1 ${dateFilter}
       GROUP BY category, type
       ORDER BY total DESC`,
      params
    );

    // Summary totals
    const summaryResult = await query(
      `SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense
       FROM transactions
       WHERE user_id = $1 ${dateFilter}`,
      params
    );

    const totalIncome = parseFloat(summaryResult.rows[0].total_income);
    const totalExpense = parseFloat(summaryResult.rows[0].total_expense);

    return NextResponse.json(
      {
        month: month || 'all',
        summary: {
          totalIncome,
          totalExpense,
          balance: totalIncome - totalExpense,
        },
        categoryBreakdown: categoryResult.rows.map((row: any) => ({
          category: row.category,
          type: row.type,
          total: parseFloat(row.total),
          count: parseInt(row.count, 10),
        })),
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Report error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate report summary' },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
