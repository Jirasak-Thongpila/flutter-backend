import { Pool } from '@neondatabase/serverless';

const connectionString = process.env.DATABASE_URL;

// Global pool instance for serverless environments to prevent multiple connections
let pool: Pool;

if (process.env.NODE_ENV === 'production') {
  pool = new Pool({ connectionString: connectionString || '' });
} else {
  // In development, preserve pool across module reloads
  let globalWithPool = global as typeof globalThis & {
    _neonPool?: Pool;
  };
  if (!globalWithPool._neonPool) {
    globalWithPool._neonPool = new Pool({ connectionString: connectionString || '' });
  }
  pool = globalWithPool._neonPool;
}

export default pool;

export async function query(text: string, params?: any[]) {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set in environment variables. Please check your .env.local file.');
  }
  return pool.query(text, params);
}
