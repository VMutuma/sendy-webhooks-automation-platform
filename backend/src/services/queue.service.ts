import { publishToQueue, QUEUES } from '../config/rabbitmq';
import logger from '../utils/logger';

export interface SMSJobPayload {
  job_id: string;
  log_id: number;
  rule_id: number;
  brand_id: number;
  phone: string;
  message: string;
  retry_count: number;
  metadata: {
    subscriber_email: string;
    subscriber_name?: string;
    rule_name: string;
  };
}

export interface WhatsAppJobPayload {
  job_id: string;
  log_id: number;
  rule_id: number;
  brand_id: number;
  phone: string;
  message: string;
  media_url?: string;
  media_type?: 'image' | 'document' | 'video';
  retry_count: number;
  metadata: {
    subscriber_email: string;
    subscriber_name?: string;
    rule_name: string;
  };
}

/**
 * Queue immediate SMS job
 */
export async function queueImmediateSMS(payload: Omit<SMSJobPayload, 'job_id' | 'retry_count'>): Promise<boolean> {
  try {
    const job: SMSJobPayload = {
      ...payload,
      job_id: generateJobId(),
      retry_count: 0
    };

    const queued = await publishToQueue(QUEUES.SMS_IMMEDIATE, job);
    
    if (queued) {
      logger.info('SMS job queued (immediate)', {
        job_id: job.job_id,
        phone: job.phone,
        rule_id: job.rule_id
      });
    }

    return queued;
  } catch (error) {
    logger.error('Failed to queue immediate SMS:', error);
    return false;
  }
}

/**
 * Queue delayed SMS job
 */
export async function queueDelayedSMS(
  payload: Omit<SMSJobPayload, 'job_id' | 'retry_count'>,
  delayMinutes: number
): Promise<boolean> {
  try {
    const job: SMSJobPayload = {
      ...payload,
      job_id: generateJobId(),
      retry_count: 0
    };

    const delayMs = delayMinutes * 60 * 1000;
    const queued = await publishToQueue(QUEUES.SMS_DELAYED, job, { delay: delayMs });
    
    if (queued) {
      logger.info('SMS job queued (delayed)', {
        job_id: job.job_id,
        phone: job.phone,
        rule_id: job.rule_id,
        delay_minutes: delayMinutes
      });
    }

    return queued;
  } catch (error) {
    logger.error('Failed to queue delayed SMS:', error);
    return false;
  }
}

/**
 * Queue SMS retry job
 */
export async function queueSMSRetry(payload: SMSJobPayload): Promise<boolean> {
  try {
    const retryJob = {
      ...payload,
      retry_count: payload.retry_count + 1
    };

    const delays = [60000, 300000, 900000];
    const delayMs = delays[Math.min(retryJob.retry_count - 1, delays.length - 1)];

    const queued = await publishToQueue(QUEUES.SMS_RETRY, retryJob, { delay: delayMs });
    
    if (queued) {
      logger.info('SMS retry job queued', {
        job_id: retryJob.job_id,
        retry_count: retryJob.retry_count,
        delay_ms: delayMs
      });
    }

    return queued;
  } catch (error) {
    logger.error('Failed to queue SMS retry:', error);
    return false;
  }
}

/**
 * Generate unique job ID
 */
function generateJobId(): string {
  return `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Queue immediate WhatsApp job
 */
export async function queueImmediateWhatsApp(
  payload: Omit<WhatsAppJobPayload, 'job_id' | 'retry_count'>
): Promise<boolean> {
  try {
    const job: WhatsAppJobPayload = {
      ...payload,
      job_id: generateJobId(),
      retry_count: 0
    };

    const queued = await publishToQueue(QUEUES.SMS_IMMEDIATE, job);
    
    if (queued) {
      logger.info('WhatsApp job queued (immediate)', {
        job_id: job.job_id,
        phone: job.phone,
        rule_id: job.rule_id
      });
    }

    return queued;
  } catch (error) {
    logger.error('Failed to queue immediate WhatsApp:', error);
    return false;
  }
}

/**
 * Queue delayed WhatsApp job
 */
export async function queueDelayedWhatsApp(
  payload: Omit<WhatsAppJobPayload, 'job_id' | 'retry_count'>,
  delayMinutes: number
): Promise<boolean> {
  try {
    const job: WhatsAppJobPayload = {
      ...payload,
      job_id: generateJobId(),
      retry_count: 0
    };

    const delayMs = delayMinutes * 60 * 1000;
    const queued = await publishToQueue(QUEUES.SMS_DELAYED, job, { delay: delayMs });
    
    if (queued) {
      logger.info('WhatsApp job queued (delayed)', {
        job_id: job.job_id,
        phone: job.phone,
        rule_id: job.rule_id,
        delay_minutes: delayMinutes
      });
    }

    return queued;
  } catch (error) {
    logger.error('Failed to queue delayed WhatsApp:', error);
    return false;
  }
}

/**
 * Queue WhatsApp retry job
 */
export async function queueWhatsAppRetry(payload: WhatsAppJobPayload): Promise<boolean> {
  try {
    const retryJob = {
      ...payload,
      retry_count: payload.retry_count + 1
    };

    const delays = [60000, 300000, 900000];
    const delayMs = delays[Math.min(retryJob.retry_count - 1, delays.length - 1)];

    const queued = await publishToQueue(QUEUES.SMS_RETRY, retryJob, { delay: delayMs });
    
    if (queued) {
      logger.info('WhatsApp retry job queued', {
        job_id: retryJob.job_id,
        retry_count: retryJob.retry_count,
        delay_ms: delayMs
      });
    }

    return queued;
  } catch (error) {
    logger.error('Failed to queue WhatsApp retry:', error);
    return false;
  }
}