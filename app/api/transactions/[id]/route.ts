import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { query } from '@/lib/db';
import { logEvent } from '@/lib/logger';

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

/**
 * PUT /api/transactions/[id]
 * Updates an existing transaction record.
 */
export async function PUT(request: Request, { params }: RouteParams) {
  const authUser = await getAuthUser(request);
  if (!authUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: 'Transaction ID is required' }, { status: 400 });
  }

  try {
    // Check if transaction exists and belongs to user
    const checkResult = await query(
      'SELECT id FROM transactions WHERE id = $1 AND user_id = $2',
      [id, authUser.userId]
    );

    if (checkResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Transaction not found or access denied.' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { type, amount, category, description, date } = body;

    // Validation
    if (!type || !['income', 'expense'].includes(type)) {
      return NextResponse.json(
        { error: "Invalid transaction type. Must be 'income' or 'expense'." },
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
      `UPDATE transactions
       SET type = $1, amount = $2, category = $3, description = $4, date = $5, updated_at = CURRENT_TIMESTAMP
       WHERE id = $6 AND user_id = $7
       RETURNING id, user_id, type, amount, category, description, date::text as date, updated_at`,
      [type, numericAmount, category.trim(), description ? description.trim() : '', transactionDate, id, authUser.userId]
    );

    const updatedTx = result.rows[0];

    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    await logEvent({
      userId: authUser.userId,
      action: 'UPDATE_TRANSACTION',
      details: {
        transactionId: updatedTx.id,
        type: updatedTx.type,
        amount: updatedTx.amount,
        category: updatedTx.category,
        description: updatedTx.description,
        date: updatedTx.date,
      },
      ipAddress,
      userAgent,
    });

    return NextResponse.json(
      {
        message: 'Transaction updated successfully',
        transaction: updatedTx,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error updating transaction:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update transaction' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/transactions/[id]
 * Deletes a specific transaction record.
 */
export async function DELETE(request: Request, { params }: RouteParams) {
  const authUser = await getAuthUser(request);
  if (!authUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: 'Transaction ID is required' }, { status: 400 });
  }

  try {
    const result = await query(
      'DELETE FROM transactions WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, authUser.userId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Transaction not found or access denied.' },
        { status: 404 }
      );
    }

    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    await logEvent({
      userId: authUser.userId,
      action: 'DELETE_TRANSACTION',
      details: { transactionId: id },
      ipAddress,
      userAgent,
    });

    return NextResponse.json(
      { message: 'Transaction deleted successfully', id },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error deleting transaction:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete transaction' },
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

