import axios from 'axios';
import { query } from '../config/database';
import { RowDataPacket } from 'mysql2';
import logger from '../utils/logger';
import crypto from 'crypto';

interface BeemConfig {
  api_key: string;
  api_secret: string;
  sender_name: string;
  base_url: string;
}

interface SendSMSParams {
  phone: string;
  message: string;
  senderName?: string;
}

interface SendWhatsAppParams {
  phone: string;
  message: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'document' | 'video';
}

interface BeemSMSResponse {
  code: number;
  message: string;
  request_id?: string;
  data?: any;
}

interface BeemWhatsAppResponse {
  code: number;
  message: string;
  request_id?: string;
  data?: any;
}

const ALGORITHM = 'aes-256-gcm';

/**
 * Encrypt text
 */
function encrypt(text: string): string {
  const KEY = Buffer.from(process.env.ENCRYPTION_KEY || '', 'hex');
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();
  return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
}

/**
 * Decrypt text
 */
function decrypt(encrypted: string): string {
  const KEY = Buffer.from(process.env.ENCRYPTION_KEY || '', 'hex');
  const parts = encrypted.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const authTag = Buffer.from(parts[1], 'hex');
  const encryptedText = parts[2];
  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
  decipher.setAuthTag(authTag);
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

/**
 * Get Beem configuration from database
 */
export async function getBeemConfig(): Promise<BeemConfig | null> {
  try {
    const sql = `SELECT * FROM beem_config WHERE id = 1 AND is_active = TRUE`;
    const rows = await query<RowDataPacket[]>(sql);
    
    if (rows.length === 0) {
      logger.warn('Beem configuration not found');
      return null;
    }
    
    const config = rows[0];
    
    return {
      api_key: decrypt(config.api_key),
      api_secret: decrypt(config.api_secret),
      sender_name: config.sender_name,
      base_url: config.base_url
    };
  } catch (error) {
    logger.error('Error getting Beem config:', error);
    return null;
  }
}

/**
 * Save Beem configuration to database
 */
export async function saveBeemConfig(
  apiKey: string,
  apiSecret: string,
  senderName: string
): Promise<boolean> {
  try {
    const encryptedKey = encrypt(apiKey);
    const encryptedSecret = encrypt(apiSecret);
    
    const sql = `
      INSERT INTO beem_config (id, api_key, api_secret, sender_name)
      VALUES (1, ?, ?, ?)
      ON DUPLICATE KEY UPDATE 
        api_key = VALUES(api_key),
        api_secret = VALUES(api_secret),
        sender_name = VALUES(sender_name),
        updated_at = CURRENT_TIMESTAMP
    `;
    
    await query(sql, [encryptedKey, encryptedSecret, senderName]);
    logger.info('Beem configuration saved successfully');
    return true;
  } catch (error) {
    logger.error('Error saving Beem config:', error);
    return false;
  }
}

/**
 * Send SMS via Beem API
 */
export async function sendSMS(params: SendSMSParams): Promise<BeemSMSResponse> {
  try {
    const config = await getBeemConfig();
    
    if (!config) {
      throw new Error('Beem configuration not found');
    }

    let phone = params.phone.trim();
    if (!phone.startsWith('+')) {
      phone = '+' + phone;
    }

    const requestBody = {
      source_addr: params.senderName || config.sender_name,
      encoding: 0,
      schedule_time: '',
      message: params.message,
      recipients: [
        {
          recipient_id: '1',
          dest_addr: phone
        }
      ]
    };

    logger.debug('Sending SMS via Beem', { phone, message: params.message });

    const response = await axios.post(
      `${config.base_url}/v1/send`,
      requestBody,
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.api_key}`
        },
        timeout: 10000
      }
    );

    logger.info('SMS sent successfully via Beem', {
      phone,
      request_id: response.data.request_id
    });

    return {
      code: response.data.code || 100,
      message: response.data.message || 'Success',
      request_id: response.data.request_id,
      data: response.data
    };

  } catch (error: any) {
    logger.error('Failed to send SMS via Beem:', {
      error: error.message,
      response: error.response?.data
    });

    return {
      code: error.response?.data?.code || 500,
      message: error.response?.data?.message || error.message,
      data: error.response?.data
    };
  }
}

/**
 * Test Beem connection
 */
export async function testBeemConnection(): Promise<{ success: boolean; message: string }> {
  try {
    const config = await getBeemConfig();
    
    if (!config) {
      return { success: false, message: 'Beem configuration not found' };
    }

    const response = await axios.get(
      `${config.base_url}/v1/account`,
      {
        headers: {
          'Authorization': `Bearer ${config.api_key}`
        },
        timeout: 5000
      }
    );

    if (response.status === 200) {
      logger.info('Beem connection test successful');
      return { success: true, message: 'Connection successful' };
    }

    return { success: false, message: 'Unexpected response from Beem' };

  } catch (error: any) {
    logger.error('Beem connection test failed:', error.message);
    return { 
      success: false, 
      message: error.response?.data?.message || error.message 
    };
  }
}

/**
 * Send WhatsApp message via Beem API
 */
export async function sendWhatsApp(params: SendWhatsAppParams): Promise<BeemWhatsAppResponse> {
  try {
    const config = await getBeemConfig();
    
    if (!config) {
      throw new Error('Beem configuration not found');
    }

    let phone = params.phone.trim();
    if (!phone.startsWith('+')) {
      phone = '+' + phone;
    }

    const requestBody: any = {
      source_addr: config.sender_name || 'BEEM',
      message: params.message,
      recipients: [
        {
          recipient_id: '1',
          dest_addr: phone
        }
      ]
    };

    if (params.mediaUrl) {
      requestBody.media = {
        url: params.mediaUrl,
        type: params.mediaType || 'image'
      };
    }

    logger.debug('Sending WhatsApp via Beem', { 
      phone, 
      message: params.message,
      has_media: !!params.mediaUrl 
    });

    const response = await axios.post(
      `${config.base_url}/v1/whatsapp/send`,
      requestBody,
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.api_key}`
        },
        timeout: 15000
      }
    );

    logger.info('WhatsApp sent successfully via Beem', {
      phone,
      request_id: response.data.request_id
    });

    return {
      code: response.data.code || 100,
      message: response.data.message || 'Success',
      request_id: response.data.request_id,
      data: response.data
    };

  } catch (error: any) {
    logger.error('Failed to send WhatsApp via Beem:', {
      error: error.message,
      response: error.response?.data
    });

    return {
      code: error.response?.data?.code || 500,
      message: error.response?.data?.message || error.message,
      data: error.response?.data
    };
  }
}