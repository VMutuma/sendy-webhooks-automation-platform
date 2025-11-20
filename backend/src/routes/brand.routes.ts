import { Router } from 'express';
import * as brandController from '../controllers/brand.controller';

const router = Router();

router.get('/', brandController.getAllBrands);
router.get('/:id', brandController.getBrandById);
router.post('/', brandController.createBrand);
router.put('/:id', brandController.updateBrand);
router.delete('/:id', brandController.deleteBrand);
router.get('/:id/webhook-url', brandController.getWebhookUrl);

export default router;