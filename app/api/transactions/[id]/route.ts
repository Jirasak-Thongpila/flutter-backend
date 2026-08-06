import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { query } from '@/lib/db';
import { logEvent } from '@/lib/logger';
import { getClientInfo, validateTransactionPayload, errorResponse } from '@/lib/utils';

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
    const validation = validateTransactionPayload(body);

    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        { error: validation.error || 'Invalid payload' },
        { status: 400 }
      );
    }

    const { type, amount, category, description, date } = validation.data;

    const result = await query(
      `UPDATE transactions
       SET type = $1, amount = $2, category = $3, description = $4, date = $5, updated_at = CURRENT_TIMESTAMP
       WHERE id = $6 AND user_id = $7
       RETURNING id, user_id, type, amount, category, description, date::text as date, updated_at`,
      [type, amount, category, description, date, id, authUser.userId]
    );

    const updatedTx = result.rows[0];
    const { ipAddress, userAgent } = getClientInfo(request);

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
  } catch (error) {
    return errorResponse(error, 'Failed to update transaction');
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

    const { ipAddress, userAgent } = getClientInfo(request);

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
  } catch (error) {
    return errorResponse(error, 'Failed to delete transaction');
  }
}

