import { Request, Response } from 'express';
import { getBrandBySlug } from '../database/queries/brand.queries';
import { SendyWebhookPayload, ProcessedWebhookData } from '../types/webhook.types';
import { findMatchingRules, replaceTemplateVariables } from '../services/rules.service';
import { queueImmediateSMS, queueDelayedSMS, queueImmediateWhatsApp, queueDelayedWhatsApp } from '../services/queue.service';
import { createExecutionLog } from '../database/queries/log.queries';
import logger from '../utils/logger';

/**
 * Handle incoming Sendy webhooks
 */
export async function handleSendyWebhook(req: Request, res: Response): Promise<void> {
  try {
    const brandSlug = req.params.brandSlug;
    const payload: SendyWebhookPayload = req.body;

    logger.info(`Webhook received for brand: ${brandSlug}`, { payload });

    const brand = await getBrandBySlug(brandSlug);
    if (!brand) {
      logger.warn(`Webhook received for unknown brand: ${brandSlug}`);
      res.status(404).json({ 
        success: false, 
        error: 'Brand not found' 
      });
      return;
    }

    if (!brand.is_active) {
      logger.warn(`Webhook received for inactive brand: ${brandSlug}`);
      res.status(403).json({ 
        success: false, 
        error: 'Brand is inactive' 
      });
      return;
    }

    if (!payload.event || !payload.email) {
      logger.warn('Invalid webhook payload - missing event or email', { payload });
      res.status(400).json({ 
        success: false, 
        error: 'Invalid payload - missing required fields' 
      });
      return;
    }

    const customFields: Record<string, any> = {};
    Object.keys(payload).forEach(key => {
      if (key.startsWith('custom_') || !['event', 'list_id', 'email', 'name', 'phone', 'autoresponder_number', 'campaign_id'].includes(key)) {
        customFields[key] = payload[key];
      }
    });

    const webhookData: ProcessedWebhookData = {
      brandId: brand.id,
      brandSlug: brand.slug,
      event: payload.event,
      subscriberEmail: payload.email,
      subscriberName: payload.name,
      subscriberPhone: payload.phone,
      listId: payload.list_id,
      autoresponderNumber: payload.autoresponder_number,
      campaignId: payload.campaign_id,
      customFields
    };

    logger.info(`Webhook processed for ${brandSlug}`, { 
      event: webhookData.event, 
      email: webhookData.subscriberEmail 
    });

    await processWebhookRules(webhookData);

    res.status(200).json({ 
      success: true, 
      message: 'Webhook received and processing' 
    });

  } catch (error) {
    logger.error('Error processing webhook:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to process webhook' 
    });
  }
}

/**
 * Handle Beem delivery receipts (for tracking delivery status)
 */
export async function handleBeemDeliveryReceipt(req: Request, res: Response): Promise<void> {
  try {
    const payload = req.body;
    
    logger.info('Beem delivery receipt received', { payload });

    // TODO: Day 5 - Update execution_logs status based on Beem delivery receipt
    // Extract message_id and status from payload
    // Update execution_logs table
    // Insert into sms_metrics table

    res.status(200).json({ success: true, message: 'Delivery receipt processed' });
  } catch (error) {
    logger.error('Error processing Beem delivery receipt:', error);
    res.status(500).json({ success: false, error: 'Failed to process delivery receipt' });
  }
}

/**
 * Process webhook through rules engine and queue SMS jobs
 */
async function processWebhookRules(webhookData: ProcessedWebhookData): Promise<void> {
  try {
    const matchingRules = await findMatchingRules(webhookData);

    if (matchingRules.length === 0) {
      logger.info('No matching rules found for webhook', {
        brandSlug: webhookData.brandSlug,
        event: webhookData.event
      });
      return;
    }

    for (const rule of matchingRules) {
      for (const action of rule.actions) {
        if (!webhookData.subscriberPhone) {
          logger.warn(`Skipping ${action.type} action - no phone number for ${webhookData.subscriberEmail}`);
          continue;
        }

        const message = replaceTemplateVariables(action.template, webhookData);

        const logId = await createExecutionLog({
          rule_id: rule.id,
          brand_id: webhookData.brandId,
          subscriber_email: webhookData.subscriberEmail,
          subscriber_phone: webhookData.subscriberPhone,
          subscriber_name: webhookData.subscriberName,
          action_type: action.type,
          message_content: message,
          status: 'queued'
        });

        const jobMetadata = {
          subscriber_email: webhookData.subscriberEmail,
          subscriber_name: webhookData.subscriberName,
          rule_name: rule.name
        };

        if (action.type === 'beem_sms') {
          const smsPayload = {
            log_id: logId,
            rule_id: rule.id,
            brand_id: webhookData.brandId,
            phone: webhookData.subscriberPhone,
            message: message,
            metadata: jobMetadata
          };

          if (action.delay_minutes === 0) {
            await queueImmediateSMS(smsPayload);
          } else {
            await queueDelayedSMS(smsPayload, action.delay_minutes);
          }

          logger.info(`SMS job created for rule: ${rule.name}`, {
            log_id: logId,
            phone: webhookData.subscriberPhone,
            delay: action.delay_minutes
          });
        }

        if (action.type === 'beem_whatsapp') {
          const whatsappPayload = {
            log_id: logId,
            rule_id: rule.id,
            brand_id: webhookData.brandId,
            phone: webhookData.subscriberPhone,
            message: message,
            media_url: action.media_url,
            media_type: action.media_type,
            metadata: jobMetadata
          };

          if (action.delay_minutes === 0) {
            await queueImmediateWhatsApp(whatsappPayload);
          } else {
            await queueDelayedWhatsApp(whatsappPayload, action.delay_minutes);
          }

          logger.info(`WhatsApp job created for rule: ${rule.name}`, {
            log_id: logId,
            phone: webhookData.subscriberPhone,
            delay: action.delay_minutes,
            has_media: !!action.media_url
          });
        }
      }
    }
  } catch (error) {
    logger.error('Error processing webhook rules:', error);
  }
}