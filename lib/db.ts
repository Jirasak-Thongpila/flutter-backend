import { neon } from '@neondatabase/serverless';

let sqlClient: ReturnType<typeof neon> | null = null;

function getSql(): ReturnType<typeof neon> {
  if (sqlClient) return sqlClient;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set in environment variables. Please check your .env file.');
  }
  sqlClient = neon(connectionString);
  return sqlClient;
}

export async function query<T = any>(text: string, params?: any[]): Promise<{ rows: T[] }> {
  const rows = await getSql()(text, params || []);
  return { rows: rows as T[] };
}
