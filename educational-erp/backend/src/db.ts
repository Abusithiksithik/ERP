import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Use environment variables or default values
const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432', 10),
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'postgres',
  database: process.env.PGDATABASE || 'educational_erp',
});

// Test connection and log errors
pool.on('error', (err: any) => {
  console.error('Unexpected error on idle client', err);
});

export default {
  query: (text: string, params?: any[]) => pool.query(text, params),
  pool,
};
