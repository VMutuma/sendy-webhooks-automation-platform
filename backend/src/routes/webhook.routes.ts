import { Router } from 'express';
import * as webhookController from '../controllers/webhook.controller';

const router = Router();

router.post('/sendy/:brandSlug', webhookController.handleSendyWebhook);
router.post('/beem/delivery', webhookController.handleBeemDeliveryReceipt);

export default router;