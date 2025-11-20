import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from 'dotenv';
import logger from './utils/logger';
import brandRoutes from './routes/brand.routes';
import webhookRoutes from './routes/webhook.routes';
import ruleRoutes from './routes/rule.routes';
import settingsRoutes from './routes/settings.routes';

config();

const app: Application = express();

app.use(helmet());

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use((req: Request, res: Response, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('user-agent')
  });
  next();
});

app.get('/health', (req: Request, res: Response) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    service: 'Sendy-Beem Automation Platform'
  });
});

app.use('/api/brands', brandRoutes);
app.use('/api/webhook', webhookRoutes);
app.use('/api/rules', ruleRoutes);
app.use('/api/settings', settingsRoutes);

app.use((req: Request, res: Response) => {
  res.status(404).json({ 
    success: false, 
    error: 'Route not found' 
  });
});

app.use((err: any, req: Request, res: Response, next: any) => {
  logger.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal server error'
  });
});

export default app;