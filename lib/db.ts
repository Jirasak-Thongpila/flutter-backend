import { neon } from '@neondatabase/serverless';

export async function query(text: string, params?: any[]) {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set in environment variables. Please check your .env file.');
  }

  const sql = neon(connectionString);
  const rows = await sql(text, params || []);
  return { rows: rows as any[] };
}
