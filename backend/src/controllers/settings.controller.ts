import { Request, Response } from 'express';
import { saveBeemConfig, testBeemConnection, getBeemConfig } from '../services/beem.service';
import logger from '../utils/logger';

/**
 * Get Beem configuration (masked)
 */
export async function getBeemSettings(req: Request, res: Response): Promise<void> {
  try {
    const config = await getBeemConfig();
    
    if (!config) {
      res.json({ 
        success: true, 
        data: null,
        message: 'Beem configuration not set'
      });
      return;
    }
    
    res.json({ 
      success: true, 
      data: {
        api_key: maskString(config.api_key),
        api_secret: maskString(config.api_secret),
        sender_name: config.sender_name,
        is_configured: true
      }
    });
  } catch (error) {
    logger.error('Error getting Beem settings:', error);
    res.status(500).json({ success: false, error: 'Failed to get Beem settings' });
  }
}

/**
 * Update Beem configuration
 */
export async function updateBeemSettings(req: Request, res: Response): Promise<void> {
  try {
    const { api_key, api_secret, sender_name } = req.body;
    
    if (!api_key || !api_secret || !sender_name) {
      res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: api_key, api_secret, sender_name' 
      });
      return;
    }
    
    if (sender_name.length > 11) {
      res.status(400).json({ 
        success: false, 
        error: 'Sender name must be 11 characters or less' 
      });
      return;
    }
    
    const saved = await saveBeemConfig(api_key, api_secret, sender_name);
    
    if (!saved) {
      res.status(500).json({ 
        success: false, 
        error: 'Failed to save Beem configuration' 
      });
      return;
    }
    
    logger.info(' Beem configuration updated');
    res.json({ 
      success: true, 
      message: 'Beem configuration saved successfully',
      data: {
        sender_name,
        is_configured: true
      }
    });
  } catch (error) {
    logger.error('Error updating Beem settings:', error);
    res.status(500).json({ success: false, error: 'Failed to update Beem settings' });
  }
}

/**
 * Test Beem connection
 */
export async function testBeem(req: Request, res: Response): Promise<void> {
  try {
    const result = await testBeemConnection();
    
    if (result.success) {
      res.json({ 
        success: true, 
        message: result.message 
      });
    } else {
      res.status(400).json({ 
        success: false, 
        error: result.message 
      });
    }
  } catch (error) {
    logger.error('Error testing Beem connection:', error);
    res.status(500).json({ success: false, error: 'Failed to test Beem connection' });
  }
}

/**
 * Mask sensitive string (show first 4 and last 4 characters)
 */
function maskString(str: string): string {
  if (str.length <= 8) {
    return '****';
  }
  return str.substring(0, 4) + '****' + str.substring(str.length - 4);
}