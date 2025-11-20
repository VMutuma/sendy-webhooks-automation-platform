import mysql from 'mysql2/promise';
import { config } from 'dotenv';
import logger from '../utils/logger';

config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
});

export async function testConnection(): Promise<boolean> {
  try {
    const connection = await pool.getConnection();
    logger.info('Database connection established successfully');
    connection.release();
    return true;
  } catch (error) {
    logger.error(' Database connection failed:', error);
    return false;
  }
}

// Execute query with prepared statement
export async function query<T = any>(
  sql: string,
  params?: any[]
): Promise<T> {
  try {
    const [rows] = await pool.execute(sql, params);
    return rows as T;
  } catch (error) {
    logger.error('Database query error:', { sql, params, error });
    throw error;
  }
}

// Execute single query (for INSERT, UPDATE, DELETE)
export async function execute(
  sql: string,
  params?: any[]
): Promise<any> {
  try {
    const [result] = await pool.execute(sql, params);
    return result;
  } catch (error) {
    logger.error('Database execute error:', { sql, params, error });
    throw error;
  }
}

// Get a connection for transactions
export async function getConnection() {
  return await pool.getConnection();
}

export default pool;