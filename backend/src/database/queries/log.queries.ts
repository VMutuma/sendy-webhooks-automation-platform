import { query, execute } from '../../config/database';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface ExecutionLog {
  id: number;
  rule_id: number;
  brand_id: number;
  triggered_at: Date;
  subscriber_email: string;
  subscriber_phone: string | null;
  subscriber_name: string | null;
  action_type: string;
  status: 'pending' | 'queued' | 'sent' | 'delivered' | 'failed' | 'bounced';
  beem_message_id: string | null;
  message_content: string | null;
  response_data: any;
  error_message: string | null;
  retry_count: number;
  cost_amount: number | null;
}

export interface CreateLogDto {
  rule_id: number;
  brand_id: number;
  subscriber_email: string;
  subscriber_phone?: string;
  subscriber_name?: string;
  action_type: string;
  message_content: string;
  status?: 'pending' | 'queued' | 'sent' | 'delivered' | 'failed' | 'bounced';
}

/**
 * Create execution log
 */
export async function createExecutionLog(data: CreateLogDto): Promise<number> {
  const sql = `
    INSERT INTO execution_logs (
      rule_id, brand_id, subscriber_email, subscriber_phone, 
      subscriber_name, action_type, message_content, status
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  const result = await execute(sql, [
    data.rule_id,
    data.brand_id,
    data.subscriber_email,
    data.subscriber_phone || null,
    data.subscriber_name || null,
    data.action_type,
    data.message_content,
    data.status || 'pending'
  ]) as ResultSetHeader;
  
  return result.insertId;
}

/**
 * Update execution log status
 */
export async function updateLogStatus(
  logId: number,
  status: string,
  beemMessageId?: string,
  responseData?: any,
  errorMessage?: string
): Promise<boolean> {
  const sql = `
    UPDATE execution_logs 
    SET status = ?, 
        beem_message_id = ?,
        response_data = ?,
        error_message = ?
    WHERE id = ?
  `;
  
  const result = await execute(sql, [
    status,
    beemMessageId || null,
    responseData ? JSON.stringify(responseData) : null,
    errorMessage || null,
    logId
  ]) as ResultSetHeader;
  
  return result.affectedRows > 0;
}

/**
 * Increment retry count
 */
export async function incrementRetryCount(logId: number): Promise<boolean> {
  const sql = `UPDATE execution_logs SET retry_count = retry_count + 1 WHERE id = ?`;
  const result = await execute(sql, [logId]) as ResultSetHeader;
  return result.affectedRows > 0;
}

/**
 * Get execution log by ID
 */
export async function getLogById(id: number): Promise<ExecutionLog | null> {
  const sql = `SELECT * FROM execution_logs WHERE id = ?`;
  const rows = await query<RowDataPacket[]>(sql, [id]);
  return rows.length > 0 ? (rows[0] as ExecutionLog) : null;
}

/**
 * Get execution logs by Beem message ID
 */
export async function getLogByBeemMessageId(messageId: string): Promise<ExecutionLog | null> {
  const sql = `SELECT * FROM execution_logs WHERE beem_message_id = ? LIMIT 1`;
  const rows = await query<RowDataPacket[]>(sql, [messageId]);
  return rows.length > 0 ? (rows[0] as ExecutionLog) : null;
}

/**
 * Get all execution logs with filters
 */
export async function getExecutionLogs(filters: {
  brandId?: number;
  ruleId?: number;
  status?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}): Promise<ExecutionLog[]> {
  let sql = `SELECT * FROM execution_logs WHERE 1=1`;
  const params: any[] = [];
  
  if (filters.brandId) {
    sql += ` AND brand_id = ?`;
    params.push(filters.brandId);
  }
  
  if (filters.ruleId) {
    sql += ` AND rule_id = ?`;
    params.push(filters.ruleId);
  }
  
  if (filters.status) {
    sql += ` AND status = ?`;
    params.push(filters.status);
  }
  
  if (filters.startDate) {
    sql += ` AND triggered_at >= ?`;
    params.push(filters.startDate);
  }
  
  if (filters.endDate) {
    sql += ` AND triggered_at <= ?`;
    params.push(filters.endDate);
  }
  
  sql += ` ORDER BY triggered_at DESC`;
  
  if (filters.limit) {
    sql += ` LIMIT ?`;
    params.push(filters.limit);
  }
  
  if (filters.offset) {
    sql += ` OFFSET ?`;
    params.push(filters.offset);
  }
  
  const rows = await query<RowDataPacket[]>(sql, params);
  return rows as ExecutionLog[];
}

/**
 * Insert SMS metric event
 */
export async function insertSMSMetric(
  logId: number,
  eventType: 'sent' | 'delivered' | 'clicked' | 'bounced' | 'failed',
  metadata?: any
): Promise<number> {
  const sql = `
    INSERT INTO sms_metrics (log_id, event_type, metadata)
    VALUES (?, ?, ?)
  `;
  
  const result = await execute(sql, [
    logId,
    eventType,
    metadata ? JSON.stringify(metadata) : null
  ]) as ResultSetHeader;
  
  return result.insertId;
}