import { query } from './db';

export interface LogParams {
  userId?: string | null;
  action: string;
  details?: any;
  ipAddress?: string | null;
  userAgent?: string | null;
}

/**
 * Saves an event log entry into audit_logs table asynchronously.
 * Safely handles missing table or errors so API operations are never blocked.
 */
export async function logEvent({
  userId = null,
  action,
  details = null,
  ipAddress = null,
  userAgent = null,
}: LogParams): Promise<void> {
  try {
    const detailsJson = details ? (typeof details === 'object' ? JSON.stringify(details) : String(details)) : null;

    await query(
      `INSERT INTO audit_logs (user_id, action, details, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, action, detailsJson, ipAddress, userAgent]
    );
  } catch (error) {
    // Log to console if DB fails or table is not created yet
    console.warn(`[Logger Warning] Could not save log (${action}) to DB:`, error);
  }
}
