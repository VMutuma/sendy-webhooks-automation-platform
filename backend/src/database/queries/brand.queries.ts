import { query, execute } from '../../config/database';
import { Brand, CreateBrandDto, UpdateBrandDto } from '../../types/brand.types';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

/**
 * Get all brands
 */
export async function getAllBrands(): Promise<Brand[]> {
  const sql = `
    SELECT * FROM brands 
    ORDER BY created_at DESC
  `;
  const rows = await query<RowDataPacket[]>(sql);
  return rows as Brand[];
}

/**
 * Get brand by ID
 */
export async function getBrandById(id: number): Promise<Brand | null> {
  const sql = `
    SELECT * FROM brands 
    WHERE id = ?
  `;
  const rows = await query<RowDataPacket[]>(sql, [id]);
  return rows.length > 0 ? (rows[0] as Brand) : null;
}

/**
 * Get brand by slug
 */
export async function getBrandBySlug(slug: string): Promise<Brand | null> {
  const sql = `
    SELECT * FROM brands 
    WHERE slug = ?
  `;
  const rows = await query<RowDataPacket[]>(sql, [slug]);
  return rows.length > 0 ? (rows[0] as Brand) : null;
}

/**
 * Create new brand
 */
export async function createBrand(data: CreateBrandDto): Promise<number> {
  const sql = `
    INSERT INTO brands (name, slug, sendy_url, sendy_api_key, webhook_secret)
    VALUES (?, ?, ?, ?, ?)
  `;
  const result = await execute(sql, [
    data.name,
    data.slug,
    data.sendy_url,
    data.sendy_api_key || null,
    data.webhook_secret || null
  ]) as ResultSetHeader;
  
  return result.insertId;
}

/**
 * Update brand
 */
export async function updateBrand(id: number, data: UpdateBrandDto): Promise<boolean> {
  const fields: string[] = [];
  const values: any[] = [];

  if (data.name !== undefined) {
    fields.push('name = ?');
    values.push(data.name);
  }
  if (data.slug !== undefined) {
    fields.push('slug = ?');
    values.push(data.slug);
  }
  if (data.sendy_url !== undefined) {
    fields.push('sendy_url = ?');
    values.push(data.sendy_url);
  }
  if (data.sendy_api_key !== undefined) {
    fields.push('sendy_api_key = ?');
    values.push(data.sendy_api_key);
  }
  if (data.webhook_secret !== undefined) {
    fields.push('webhook_secret = ?');
    values.push(data.webhook_secret);
  }
  if (data.is_active !== undefined) {
    fields.push('is_active = ?');
    values.push(data.is_active);
  }

  if (fields.length === 0) return false;

  values.push(id);
  const sql = `UPDATE brands SET ${fields.join(', ')} WHERE id = ?`;
  
  const result = await execute(sql, values) as ResultSetHeader;
  return result.affectedRows > 0;
}

/**
 * Delete brand
 */
export async function deleteBrand(id: number): Promise<boolean> {
  const sql = `DELETE FROM brands WHERE id = ?`;
  const result = await execute(sql, [id]) as ResultSetHeader;
  return result.affectedRows > 0;
}

/**
 * Check if slug exists
 */
export async function slugExists(slug: string, excludeId?: number): Promise<boolean> {
  let sql = `SELECT COUNT(*) as count FROM brands WHERE slug = ?`;
  const params: any[] = [slug];
  
  if (excludeId) {
    sql += ` AND id != ?`;
    params.push(excludeId);
  }
  
  const rows = await query<RowDataPacket[]>(sql, params);
  return rows[0].count > 0;
}