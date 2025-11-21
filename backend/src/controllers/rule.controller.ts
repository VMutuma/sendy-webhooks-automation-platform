import { Request, Response } from 'express';
import * as ruleQueries from '../database/queries/rule.queries';
import { getBrandById } from '../database/queries/brand.queries';
import { CreateRuleDto, UpdateRuleDto } from '../types/rule.types';
import logger from '../utils/logger';

/**
 * Get all rules (optionally filter by brand)
 */
export async function getAllRules(req: Request, res: Response): Promise<void> {
  try {
    const brandId = req.query.brand_id ? parseInt(req.query.brand_id as string) : undefined;
    const rules = await ruleQueries.getAllRules(brandId);
    res.json({ success: true, data: rules });
  } catch (error) {
    logger.error('Error getting rules:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch rules' });
  }
}

/**
 * Get rule by ID
 */
export async function getRuleById(req: Request, res: Response): Promise<void> {
  try {
    const id = parseInt(req.params.id);
    const rule = await ruleQueries.getRuleById(id);
    
    if (!rule) {
      res.status(404).json({ success: false, error: 'Rule not found' });
      return;
    }
    
    res.json({ success: true, data: rule });
  } catch (error) {
    logger.error('Error getting rule:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch rule' });
  }
}

/**
 * Create new rule
 */
export async function createRule(req: Request, res: Response): Promise<void> {
  try {
    const data: CreateRuleDto = req.body;
    
    if (!data.brand_id || !data.name || !data.trigger_type || !data.actions || data.actions.length === 0) {
      res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: brand_id, name, trigger_type, actions' 
      });
      return;
    }
    
    const brand = await getBrandById(data.brand_id);
    if (!brand) {
      res.status(404).json({ 
        success: false, 
        error: 'Brand not found' 
      });
      return;
    }
    
    for (const action of data.actions) {
      if (action.type !== 'beem_sms' && action.type !== 'beem_whatsapp') {
        res.status(400).json({ 
          success: false, 
          error: 'Invalid action type. Only "beem_sms" and "beem_whatsapp" are supported' 
        });
        return;
      }
      
      if (!action.template) {
        res.status(400).json({ 
          success: false, 
          error: `${action.type} action must have a template` 
        });
        return;
      }
      
      if (action.delay_minutes === undefined || action.delay_minutes < 0) {
        res.status(400).json({ 
          success: false, 
          error: `${action.type} action must have delay_minutes (0 for immediate)` 
        });
        return;
      }

      if (action.type === 'beem_whatsapp' && action.media_url) {
        if (!action.media_type) {
          res.status(400).json({ 
            success: false, 
            error: 'WhatsApp media requires media_type (image, document, or video)' 
          });
          return;
        }

        if (!['image', 'document', 'video'].includes(action.media_type)) {
          res.status(400).json({ 
            success: false, 
            error: 'WhatsApp media_type must be: image, document, or video' 
          });
          return;
        }
      }
    }
    
    const ruleId = await ruleQueries.createRule(data);
    const rule = await ruleQueries.getRuleById(ruleId);
    
    logger.info(`Rule created: ${data.name} (ID: ${ruleId})`);
    res.status(201).json({ success: true, data: rule });
  } catch (error) {
    logger.error('Error creating rule:', error);
    res.status(500).json({ success: false, error: 'Failed to create rule' });
  }
}

/**
 * Update rule
 */
export async function updateRule(req: Request, res: Response): Promise<void> {
  try {
    const id = parseInt(req.params.id);
    const data: UpdateRuleDto = req.body;
    
    const existingRule = await ruleQueries.getRuleById(id);
    if (!existingRule) {
      res.status(404).json({ success: false, error: 'Rule not found' });
      return;
    }
    
    if (data.actions) {
      for (const action of data.actions) {
        if (action.type !== 'beem_sms' && action.type !== 'beem_whatsapp') {
          res.status(400).json({ 
            success: false, 
            error: 'Invalid action type. Only "beem_sms" and "beem_whatsapp" are supported' 
          });
          return;
        }
        
        if (!action.template) {
          res.status(400).json({ 
            success: false, 
            error: `${action.type} action must have a template` 
          });
          return;
        }

        if (action.type === 'beem_whatsapp' && action.media_url) {
          if (!action.media_type) {
            res.status(400).json({ 
              success: false, 
              error: 'WhatsApp media requires media_type (image, document, or video)' 
            });
            return;
          }

          if (!['image', 'document', 'video'].includes(action.media_type)) {
            res.status(400).json({ 
              success: false, 
              error: 'WhatsApp media_type must be: image, document, or video' 
            });
            return;
          }
        }
      }
    }
    
    const updated = await ruleQueries.updateRule(id, data);
    if (!updated) {
      res.status(400).json({ success: false, error: 'No changes made' });
      return;
    }
    
    const rule = await ruleQueries.getRuleById(id);
    logger.info(`Rule updated: ${rule?.name} (ID: ${id})`);
    res.json({ success: true, data: rule });
  } catch (error) {
    logger.error('Error updating rule:', error);
    res.status(500).json({ success: false, error: 'Failed to update rule' });
  }
}

/**
 * Delete rule
 */
export async function deleteRule(req: Request, res: Response): Promise<void> {
  try {
    const id = parseInt(req.params.id);
    
    const rule = await ruleQueries.getRuleById(id);
    if (!rule) {
      res.status(404).json({ success: false, error: 'Rule not found' });
      return;
    }
    
    const deleted = await ruleQueries.deleteRule(id);
    if (!deleted) {
      res.status(500).json({ success: false, error: 'Failed to delete rule' });
      return;
    }
    
    logger.info(`Rule deleted: ${rule.name} (ID: ${id})`);
    res.json({ success: true, message: 'Rule deleted successfully' });
  } catch (error) {
    logger.error('Error deleting rule:', error);
    res.status(500).json({ success: false, error: 'Failed to delete rule' });
  }
}

/**
 * Toggle rule enabled status
 */
export async function toggleRule(req: Request, res: Response): Promise<void> {
  try {
    const id = parseInt(req.params.id);
    
    const rule = await ruleQueries.getRuleById(id);
    if (!rule) {
      res.status(404).json({ success: false, error: 'Rule not found' });
      return;
    }
    
    const toggled = await ruleQueries.toggleRuleEnabled(id);
    if (!toggled) {
      res.status(500).json({ success: false, error: 'Failed to toggle rule' });
      return;
    }
    
    const updatedRule = await ruleQueries.getRuleById(id);
    logger.info(`Rule toggled: ${rule.name} (ID: ${id}) - Enabled: ${updatedRule?.is_enabled}`);
    res.json({ success: true, data: updatedRule });
  } catch (error) {
    logger.error('Error toggling rule:', error);
    res.status(500).json({ success: false, error: 'Failed to toggle rule' });
  }
}

/**
 * Test rule with sample data
 */
export async function testRule(req: Request, res: Response): Promise<void> {
  try {
    const id = parseInt(req.params.id);
    // const sampleData = req.body;
    
    const rule = await ruleQueries.getRuleById(id);
    if (!rule) {
      res.status(404).json({ success: false, error: 'Rule not found' });
      return;
    }
    
    // TODO: Implement rule testing logic
    // Evaluate conditions against sample data
    // Return whether rule would match
    
    res.json({ 
      success: true, 
      data: { 
        rule_id: id,
        would_match: true,
        message: 'Rule testing not yet implemented'
      } 
    });
  } catch (error) {
    logger.error('Error testing rule:', error);
    res.status(500).json({ success: false, error: 'Failed to test rule' });
  }
}