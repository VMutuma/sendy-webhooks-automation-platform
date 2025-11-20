import { Request, Response } from 'express';
import * as brandQueries from '../database/queries/brand.queries';
import { CreateBrandDto, UpdateBrandDto } from '../types/brand.types';
import logger from '../utils/logger';

/**
 * Get all brands
 */
export async function getAllBrands(req: Request, res: Response): Promise<void> {
  try {
    const brands = await brandQueries.getAllBrands();
    res.json({ success: true, data: brands });
  } catch (error) {
    logger.error('Error getting brands:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch brands' });
  }
}

/**
 * Get brand by ID
 */
export async function getBrandById(req: Request, res: Response): Promise<void> {
  try {
    const id = parseInt(req.params.id);
    const brand = await brandQueries.getBrandById(id);
    
    if (!brand) {
      res.status(404).json({ success: false, error: 'Brand not found' });
      return;
    }
    
    res.json({ success: true, data: brand });
  } catch (error) {
    logger.error('Error getting brand:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch brand' });
  }
}

/**
 * Create new brand
 */
export async function createBrand(req: Request, res: Response): Promise<void> {
  try {
    const data: CreateBrandDto = req.body;
    
    if (!data.name || !data.slug || !data.sendy_url) {
      res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: name, slug, sendy_url' 
      });
      return;
    }
    
    const slugTaken = await brandQueries.slugExists(data.slug);
    if (slugTaken) {
      res.status(400).json({ 
        success: false, 
        error: 'Slug already exists. Please use a different slug.' 
      });
      return;
    }
    
    const brandId = await brandQueries.createBrand(data);
    const brand = await brandQueries.getBrandById(brandId);
    
    logger.info(`Brand created: ${data.name} (ID: ${brandId})`);
    res.status(201).json({ success: true, data: brand });
  } catch (error) {
    logger.error('Error creating brand:', error);
    res.status(500).json({ success: false, error: 'Failed to create brand' });
  }
}

/**
 * Update brand
 */
export async function updateBrand(req: Request, res: Response): Promise<void> {
  try {
    const id = parseInt(req.params.id);
    const data: UpdateBrandDto = req.body;
    
    const existingBrand = await brandQueries.getBrandById(id);
    if (!existingBrand) {
      res.status(404).json({ success: false, error: 'Brand not found' });
      return;
    }
    
    if (data.slug && data.slug !== existingBrand.slug) {
      const slugTaken = await brandQueries.slugExists(data.slug, id);
      if (slugTaken) {
        res.status(400).json({ 
          success: false, 
          error: 'Slug already exists. Please use a different slug.' 
        });
        return;
      }
    }
    
    const updated = await brandQueries.updateBrand(id, data);
    if (!updated) {
      res.status(400).json({ success: false, error: 'No changes made' });
      return;
    }
    
    const brand = await brandQueries.getBrandById(id);
    logger.info(`Brand updated: ${brand?.name} (ID: ${id})`);
    res.json({ success: true, data: brand });
  } catch (error) {
    logger.error('Error updating brand:', error);
    res.status(500).json({ success: false, error: 'Failed to update brand' });
  }
}

/**
 * Delete brand
 */
export async function deleteBrand(req: Request, res: Response): Promise<void> {
  try {
    const id = parseInt(req.params.id);
    
    const brand = await brandQueries.getBrandById(id);
    if (!brand) {
      res.status(404).json({ success: false, error: 'Brand not found' });
      return;
    }
    
    const deleted = await brandQueries.deleteBrand(id);
    if (!deleted) {
      res.status(500).json({ success: false, error: 'Failed to delete brand' });
      return;
    }
    
    logger.info(`Brand deleted: ${brand.name} (ID: ${id})`);
    res.json({ success: true, message: 'Brand deleted successfully' });
  } catch (error) {
    logger.error('Error deleting brand:', error);
    res.status(500).json({ success: false, error: 'Failed to delete brand' });
  }
}

/**
 * Get webhook URL for brand
 */
export async function getWebhookUrl(req: Request, res: Response): Promise<void> {
  try {
    const id = parseInt(req.params.id);
    const brand = await brandQueries.getBrandById(id);
    
    if (!brand) {
      res.status(404).json({ success: false, error: 'Brand not found' });
      return;
    }
    
    const webhookUrl = `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/webhook/sendy/${brand.slug}`;
    
    res.json({ 
      success: true, 
      data: { 
        brand_id: brand.id,
        brand_name: brand.name,
        webhook_url: webhookUrl 
      } 
    });
  } catch (error) {
    logger.error('Error getting webhook URL:', error);
    res.status(500).json({ success: false, error: 'Failed to get webhook URL' });
  }
}