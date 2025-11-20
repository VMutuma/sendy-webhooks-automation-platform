import { query, execute } from '../../config/database';
import { Rule, CreateRuleDto, UpdateRuleDto, TriggerType } from '../../types/rule.types';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

/**
 * Get all rules (optionally filter by brand_id)
 */
export async function getAllRules(brandId?: number): Promise<Rule[]> {
  let sql = `SELECT * FROM rules`;
  const params: any[] = [];
  
  if (brandId) {
    sql += ` WHERE brand_id = ?`;
    params.push(brandId);
  }
  
  sql += ` ORDER BY priority DESC, created_at DESC`;
  
  const rows = await query<RowDataPacket[]>(sql, params);
  return rows.map(parseRule);
}

/**
 * Get rule by ID
 */
export async function getRuleById(id: number): Promise<Rule | null> {
  const sql = `SELECT * FROM rules WHERE id = ?`;
  const rows = await query<RowDataPacket[]>(sql, [id]);
  return rows.length > 0 ? parseRule(rows[0]) : null;
}

/**
 * Get enabled rules for a brand by trigger type
 */
export async function getEnabledRulesByTrigger(
  brandId: number, 
  triggerType: TriggerType
): Promise<Rule[]> {
  const sql = `
    SELECT * FROM rules 
    WHERE brand_id = ? 
    AND trigger_type = ? 
    AND is_enabled = TRUE
    ORDER BY priority DESC, created_at DESC
  `;
  const rows = await query<RowDataPacket[]>(sql, [brandId, triggerType]);
  return rows.map(parseRule);
}

/**
 * Create new rule
 */
export async function createRule(data: CreateRuleDto): Promise<number> {
  const sql = `
    INSERT INTO rules (
      brand_id, name, description, trigger_type, trigger_config, 
      conditions, actions, priority
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  const result = await execute(sql, [
    data.brand_id,
    data.name,
    data.description || null,
    data.trigger_type,
    data.trigger_config ? JSON.stringify(data.trigger_config) : null,
    data.conditions ? JSON.stringify(data.conditions) : JSON.stringify([]),
    JSON.stringify(data.actions),
    data.priority || 0
  ]) as ResultSetHeader;
  
  return result.insertId;
}

/**
 * Update rule
 */
export async function updateRule(id: number, data: UpdateRuleDto): Promise<boolean> {
  const fields: string[] = [];
  const values: any[] = [];

  if (data.name !== undefined) {
    fields.push('name = ?');
    values.push(data.name);
  }
  if (data.description !== undefined) {
    fields.push('description = ?');
    values.push(data.description);
  }
  if (data.is_enabled !== undefined) {
    fields.push('is_enabled = ?');
    values.push(data.is_enabled);
  }
  if (data.trigger_type !== undefined) {
    fields.push('trigger_type = ?');
    values.push(data.trigger_type);
  }
  if (data.trigger_config !== undefined) {
    fields.push('trigger_config = ?');
    values.push(JSON.stringify(data.trigger_config));
  }
  if (data.conditions !== undefined) {
    fields.push('conditions = ?');
    values.push(JSON.stringify(data.conditions));
  }
  if (data.actions !== undefined) {
    fields.push('actions = ?');
    values.push(JSON.stringify(data.actions));
  }
  if (data.priority !== undefined) {
    fields.push('priority = ?');
    values.push(data.priority);
  }

  if (fields.length === 0) return false;

  values.push(id);
  const sql = `UPDATE rules SET ${fields.join(', ')} WHERE id = ?`;
  
  const result = await execute(sql, values) as ResultSetHeader;
  return result.affectedRows > 0;
}

/**
 * Delete rule
 */
export async function deleteRule(id: number): Promise<boolean> {
  const sql = `DELETE FROM rules WHERE id = ?`;
  const result = await execute(sql, [id]) as ResultSetHeader;
  return result.affectedRows > 0;
}

/**
 * Toggle rule enabled status
 */
export async function toggleRuleEnabled(id: number): Promise<boolean> {
  const sql = `UPDATE rules SET is_enabled = NOT is_enabled WHERE id = ?`;
  const result = await execute(sql, [id]) as ResultSetHeader;
  return result.affectedRows > 0;
}

/**
 * Parse database row to Rule object
 */
function parseRule(row: any): Rule {
  return {
    id: row.id,
    brand_id: row.brand_id,
    name: row.name,
    description: row.description,
    is_enabled: Boolean(row.is_enabled),
    trigger_type: row.trigger_type,
    trigger_config: row.trigger_config ? JSON.parse(row.trigger_config) : null,
    conditions: row.conditions ? JSON.parse(row.conditions) : [],
    actions: JSON.parse(row.actions),
    priority: row.priority,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}