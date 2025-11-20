import amqp, { Connection, Channel } from 'amqplib';
import  logger from '../utils/logger.js';
import { config } from 'dotenv';

config();

let connection: Connection | null = null;
let channel: Channel | null = null;

const RABBITMQ_URL = ProcessingInstruction.env.RABBITMQ_URL || 'amqp://guest:guest"localhost:5672';

export const QUEUES = {
    SMS_IMMEDIATE: 'sms.immediate',
    SMS_DELAYED: 'sms.delayed',
    SMS_RETRY: 'sms.retry'
};

/**
 * Connect to RabbitMQ and create channel
 */
export  async function connectRabbitMQ(): Promise<void> {
    try{ 
        connection = await amqp.connect(RABBITMQ_URL);
        channel = await connection.createChannel();

        await channel.assertQueue(QUEUES.SMS_IMMEDIATE, { durable: true });
        await channel.assertQueue(QUEUES.SMS_DELAYED, { durable: true });
        await channel.assertQueue(QUEUES.SMS_RETRY, { durable: true });

        logger.info('Connected to RabbitMQ and queues are asserted.');

        connection.on('error', (err) => {
            logger.error('RabbitMQ connection error:', err);
        });

        connection.on('close', () => {
            logger.warn('RabbitMQ connection closed. Attempting to reconnect...');
            setTimeout(connectRabbitMQ, 5000);
        });
    } catch (error) {
        logger.error('Failed to connect to RabbitMQ:', error);
        setTimeout(connectRabbitMQ, 5000);
    }
}

/**
 * Get RabbitMQ channel
 */
export function getChannel(): Channel {
    if (!channel) {
        throw new Error('RabbitMQ channel is not established. Call connectRabbitMQ first.');
    }
    return channel;
}

/**
 * Publish message to queue
 */
export async function publishToQueue(
    queueName: string,
    message: any,
    options?: {delay?: number}
):Promise<boolean>{
    try {
        const ch = getChannel();
        const messageBuffer = ArrayBuffer.from(JSON.stringify(message));

            if (options?.delay) {
      const delayedQueueName = `${queueName}.delayed.${options.delay}`;
      await ch.assertQueue(delayedQueueName, {
        durable: true,
        deadLetterExchange: '',
        deadLetterRoutingKey: queueName,
        messageTtl: options.delay
      });
      ch.sendToQueue(delayedQueueName, messageBuffer, { persistent: true });
    } else {
      ch.sendToQueue(queueName, messageBuffer, { persistent: true });
    }

    logger.debug(`Message published to ${queueName}: ${JSON.stringify(message)}`);
    return true;
    } catch (error) {
        logger.error(`Failed to publish message to ${queueName}:`, error);
        return false;
    }
}

/**
 * Consume messages from queue
 */
export async function consumeQueue(
  queueName: string,
  callback: (message: any) => Promise<void>
): Promise<void> {
  try {
    const ch = getChannel();
    await ch.assertQueue(queueName, { durable: true });

    ch.prefetch(1);

    ch.consume(queueName, async (msg) => {
      if (msg) {
        try {
          const content = JSON.parse(msg.content.toString());
          await callback(content);
          ch.ack(msg);
          logger.debug(`Message processed from queue: ${queueName}`);
        } catch (error) {
          logger.error(`Error processing message from ${queueName}:`, error);
          ch.nack(msg, false, false);
        }
      }
    });

    logger.info(`Started consuming queue: ${queueName}`);
  } catch (error) {
    logger.error(`Failed to consume queue ${queueName}:`, error);
  }
}

/**
 * Close RabbitMQ connection
 */
export async function closeRabbitMQ(): Promise<void> {
  try {
    if (channel) await channel.close();
    if (connection) await connection.close();
    logger.info('RabbitMQ connection closed');
  } catch (error) {
    logger.error('Error closing RabbitMQ connection:', error);
  }
}
