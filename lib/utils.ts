import { NextResponse } from 'next/server';

export interface ClientInfo {
  ipAddress: string;
  userAgent: string;
}

/**
 * Extracts client IP and User Agent from request headers.
 */
export function getClientInfo(req: Request): ClientInfo {
  const forwarded = req.headers.get('x-forwarded-for');
  const realIp = req.headers.get('x-real-ip');
  let ipAddress = '127.0.0.1';

  if (forwarded) {
    ipAddress = forwarded.split(',')[0].trim();
  } else if (realIp) {
    ipAddress = realIp.trim();
  }

  const userAgent = req.headers.get('user-agent') || 'Unknown';

  return { ipAddress, userAgent };
}

/**
 * Returns a sanitized HTTP Error Response while logging the exact error on the server console.
 */
export function errorResponse(
  error: unknown,
  fallbackMessage = 'Internal Server Error',
  status = 500
): NextResponse {
  console.error(`[API Error ${status}]`, error);
  return NextResponse.json({ error: fallbackMessage }, { status });
}

export interface TransactionValidationResult {
  valid: boolean;
  error?: string;
  data?: {
    type: 'income' | 'expense';
    amount: number;
    category: string;
    description: string | null;
    date: string;
  };
}

/**
 * Validates transaction payload for create and update operations.
 */
export function validateTransactionPayload(body: any): TransactionValidationResult {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Invalid request body' };
  }

  const { type, amount, category, description, date } = body;

  if (!type || !['income', 'expense'].includes(type)) {
    return { valid: false, error: 'Type must be either "income" or "expense"' };
  }

  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return { valid: false, error: 'Amount must be a positive number' };
  }

  if (!category || typeof category !== 'string' || !category.trim()) {
    return { valid: false, error: 'Category is required' };
  }

  // Format date or fallback to YYYY-MM-DD
  let formattedDate = date;
  if (!formattedDate || typeof formattedDate !== 'string') {
    // Local date string YYYY-MM-DD
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    formattedDate = `${year}-${month}-${day}`;
  }

  return {
    valid: true,
    data: {
      type,
      amount: parsedAmount,
      category: category.trim(),
      description: typeof description === 'string' ? description.trim() : null,
      date: formattedDate,
    },
  };
}
