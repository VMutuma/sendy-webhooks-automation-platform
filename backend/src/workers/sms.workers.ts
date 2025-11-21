import { consumeQueue, QUEUES } from '../config/rabbitmq';
import { sendSMS, sendWhatsApp } from '../services/beem.service';
import { queueSMSRetry, queueWhatsAppRetry, SMSJobPayload, WhatsAppJobPayload } from '../services/queue.service';
import { updateLogStatus, incrementRetryCount, insertSMSMetric } from '../database/queries/log.queries';
import logger from '../utils/logger';
import { config } from 'dotenv';

config();

const MAX_RETRIES = 3;

/**
 * Type guard to check if job is WhatsApp
 */
function isWhatsAppJob(job: any): job is WhatsAppJobPayload {
  return job.log_id !== undefined && (job.media_url !== undefined || job.media_type !== undefined);
}

/**
 * Process messaging job (SMS or WhatsApp)
 */
async function processMessagingJob(job: SMSJobPayload | WhatsAppJobPayload): Promise<void> {
  const isWhatsApp = isWhatsAppJob(job);
  const messageType = isWhatsApp ? 'WhatsApp' : 'SMS';

  logger.info(`Processing ${messageType} job`, {
    job_id: job.job_id,
    phone: job.phone,
    retry_count: job.retry_count
  });

  try {
    let result;

    if (isWhatsApp) {
      result = await sendWhatsApp({
        phone: job.phone,
        message: job.message,
        mediaUrl: job.media_url,
        mediaType: job.media_type
      });
    } else {
      result = await sendSMS({
        phone: job.phone,
        message: job.message
      });
    }

    if (result.code === 100 || result.code === 200) {
      await updateLogStatus(
        job.log_id,
        'sent',
        result.request_id,
        result.data
      );

      await insertSMSMetric(job.log_id, 'sent');

      logger.info(`${messageType} sent successfully`, {
        job_id: job.job_id,
        phone: job.phone,
        beem_request_id: result.request_id
      });

    } else {
      throw new Error(result.message || `${messageType} send failed`);
    }

  } catch (error: any) {
    logger.error(`${messageType} job failed`, {
      job_id: job.job_id,
      phone: job.phone,
      retry_count: job.retry_count,
      error: error.message
    });

    await incrementRetryCount(job.log_id);

    if (job.retry_count < MAX_RETRIES) {
      if (isWhatsApp) {
        await queueWhatsAppRetry(job as WhatsAppJobPayload);
      } else {
        await queueSMSRetry(job as SMSJobPayload);
      }

      logger.info(`${messageType} job queued for retry ${job.retry_count + 1}/${MAX_RETRIES}`, {
        job_id: job.job_id
      });
    } else {
      await updateLogStatus(
        job.log_id,
        'failed',
        undefined,
        undefined,
        `Failed after ${MAX_RETRIES} retries: ${error.message}`
      );

      await insertSMSMetric(job.log_id, 'failed', { error: error.message });

      logger.error(`${messageType} job permanently failed after ${MAX_RETRIES} retries`, {
        job_id: job.job_id,
        phone: job.phone
      });
    }
  }
}

/**
 * Start messaging worker (handles both SMS and WhatsApp)
 */
async function startWorker() {
  logger.info('Starting Messaging Worker (SMS + WhatsApp)...');

  try {
    await consumeQueue(QUEUES.SMS_IMMEDIATE, processMessagingJob);
    
    await consumeQueue(QUEUES.SMS_DELAYED, processMessagingJob);
    
    await consumeQueue(QUEUES.SMS_RETRY, processMessagingJob);

    logger.info('Messaging Worker started successfully');
    logger.info(`Listening to queues: ${QUEUES.SMS_IMMEDIATE}, ${QUEUES.SMS_DELAYED}, ${QUEUES.SMS_RETRY}`);
    logger.info('Processing both SMS and WhatsApp messages');

  } catch (error) {
    logger.error('Failed to start Messaging Worker:', error);
    process.exit(1);
  }
}

process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down Messaging Worker...');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received. Shutting down Messaging Worker...');
  process.exit(0);
});

startWorker();