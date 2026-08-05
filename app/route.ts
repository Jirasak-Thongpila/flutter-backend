import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'online',
    message: 'Daily Accounting REST API Server for Flutter Frontend',
    version: '1.2.0',
    endpoints: {
      auth: {
        login: 'POST /api/auth/login',
        register: 'POST /api/auth/register',
        logout: 'POST /api/auth/logout',
        me: 'GET /api/auth/me',
      },
      transactions: {
        list: 'GET /api/transactions',
        create: 'POST /api/transactions',
        update: 'PUT /api/transactions/:id',
        delete: 'DELETE /api/transactions/:id',
      },
      meta: {
        categories: 'GET /api/categories',
        reportsSummary: 'GET /api/reports/summary?month=YYYY-MM',
        logs: 'GET /api/logs?action=ACTION_NAME&limit=50',
      },
      webDashboard: {
        logsViewer: '/logs',
      },
    },
  });
}
