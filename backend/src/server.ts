import app from './app';
import { config } from 'dotenv';
import logger from './utils/logger';
import { testConnection } from './config/database';
import redis from './config/redis';
import { connectRabbitMQ } from './config/rabbitmq';

config();

const PORT = process.env.PORT || 5000;

/**
 * Start server and initialize connections
 */
async function startServer() {
  try {
    const dbConnected = await testConnection();
    if (!dbConnected) {
      logger.error('Failed to connect to database. Exiting...');
      process.exit(1);
    }

    await redis.ping();
    logger.info('Redis connection verified');

    await connectRabbitMQ();

    app.listen(PORT, () => {
      logger.info(`Server is running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
      logger.info(`Health check: http://localhost:${PORT}/health`);
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received. Closing server gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received. Closing server gracefully...');
  process.exit(0);
});

startServer();