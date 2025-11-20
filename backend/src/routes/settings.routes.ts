import { Router } from 'express';
import * as settingsController from '../controllers/settings.controller';

const router = Router();

router.get('/beem', settingsController.getBeemSettings);
router.put('/beem', settingsController.updateBeemSettings);
router.post('/beem/test', settingsController.testBeem);

export default router;