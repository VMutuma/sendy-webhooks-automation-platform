import { consumeQueue, QUEUES } from '../config/rabbitmq';
import { sendSMS } from '../services/beem.service';
import { queueSMSRetry, SMSJobPayload } from '../services/queue.service';
import { updateLogStatus, incrementRetryCount, insertSMSMetric } from '../database/queries/log.queries';
import logger from '../utils/logger';
import { config } from 'dotenv';

config();

const MAX_RETRIES = 3;

/**
 * Process SMS job
 */
async function processSMSJob(job: SMSJobPayload): Promise<void> {
  logger.info(`📲 Processing SMS job`, {
    job_id: job.job_id,
    phone: job.phone,
    retry_count: job.retry_count
  });

  try {
    const result = await sendSMS({
      phone: job.phone,
      message: job.message
    });

    if (result.code === 100 || result.code === 200) {
      await updateLogStatus(
        job.log_id,
        'sent',
        result.request_id,
        result.data
      );

      await insertSMSMetric(job.log_id, 'sent');

      logger.info(` SMS sent successfully`, {
        job_id: job.job_id,
        phone: job.phone,
        beem_request_id: result.request_id
      });

    } else {
      throw new Error(result.message || 'SMS send failed');
    }

  } catch (error: any) {
    logger.error(` SMS job failed`, {
      job_id: job.job_id,
      phone: job.phone,
      retry_count: job.retry_count,
      error: error.message
    });

    await incrementRetryCount(job.log_id);

    if (job.retry_count < MAX_RETRIES) {
      await queueSMSRetry(job);
      logger.info(` SMS job queued for retry ${job.retry_count + 1}/${MAX_RETRIES}`, {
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

      logger.error(` SMS job permanently failed after ${MAX_RETRIES} retries`, {
        job_id: job.job_id,
        phone: job.phone
      });
    }
  }
}

/**
 * Start SMS worker
 */
async function startWorker() {
  logger.info(' Starting SMS Worker...');

  try {
    await consumeQueue(QUEUES.SMS_IMMEDIATE, processSMSJob);
    
    await consumeQueue(QUEUES.SMS_DELAYED, processSMSJob);
    
    await consumeQueue(QUEUES.SMS_RETRY, processSMSJob);

    logger.info(' SMS Worker started successfully');
    logger.info(` Listening to queues: ${QUEUES.SMS_IMMEDIATE}, ${QUEUES.SMS_DELAYED}, ${QUEUES.SMS_RETRY}`);

  } catch (error) {
    logger.error(' Failed to start SMS Worker:', error);
    process.exit(1);
  }
}

process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down SMS Worker...');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received. Shutting down SMS Worker...');
  process.exit(0);
});

startWorker();