import { Router } from 'express';
import * as ruleController from '../controllers/rule.controller';

const router = Router();

router.get('/', ruleController.getAllRules);
router.get('/:id', ruleController.getRuleById);
router.post('/', ruleController.createRule);
router.put('/:id', ruleController.updateRule);
router.delete('/:id', ruleController.deleteRule);
router.patch('/:id/toggle', ruleController.toggleRule);
router.post('/:id/test', ruleController.testRule);

export default router;