import { Rule, RuleCondition } from '../types/rule.types';
import { ProcessedWebhookData } from '../types/webhook.types';
import { getEnabledRulesByTrigger } from '../database/queries/rule.queries';
import logger from '../utils/logger';

/**
 * Find matching rules for webhook data
 */
export async function findMatchingRules(
  webhookData: ProcessedWebhookData
): Promise<Rule[]> {
  try {
    const rules = await getEnabledRulesByTrigger(
      webhookData.brandId,
      webhookData.event
    );

    logger.debug(`Found ${rules.length} enabled rules for trigger: ${webhookData.event}`);

    const matchingRules = rules.filter(rule => {
      return evaluateRuleConditions(rule, webhookData);
    });

    logger.info(` ${matchingRules.length} rules matched for webhook`, {
      brandSlug: webhookData.brandSlug,
      event: webhookData.event,
      email: webhookData.subscriberEmail
    });

    return matchingRules;
  } catch (error) {
    logger.error('Error finding matching rules:', error);
    return [];
  }
}

/**
 * Evaluate if all conditions match for a rule
 */
function evaluateRuleConditions(
  rule: Rule,
  webhookData: ProcessedWebhookData
): boolean {
  if (rule.trigger_config) {
    if (rule.trigger_config.list_id && rule.trigger_config.list_id !== webhookData.listId) {
      return false;
    }
    if (rule.trigger_config.autoresponder_number && 
        rule.trigger_config.autoresponder_number !== webhookData.autoresponderNumber) {
      return false;
    }
    if (rule.trigger_config.campaign_id && 
        rule.trigger_config.campaign_id !== webhookData.campaignId) {
      return false;
    }
  }

  if (!rule.conditions || rule.conditions.length === 0) {
    return true;
  }

  return rule.conditions.every(condition => {
    return evaluateCondition(condition, webhookData);
  });
}

/**
 * Evaluate a single condition
 */
function evaluateCondition(
  condition: RuleCondition,
  webhookData: ProcessedWebhookData
): boolean {
  const fieldValue = getFieldValue(condition.field, webhookData);

  switch (condition.operator) {
    case 'equals':
      return fieldValue == condition.value;
    
    case 'not_equals':
      return fieldValue != condition.value;
    
    case 'contains':
      return String(fieldValue || '').toLowerCase().includes(String(condition.value || '').toLowerCase());
    
    case 'not_contains':
      return !String(fieldValue || '').toLowerCase().includes(String(condition.value || '').toLowerCase());
    
    case 'is_empty':
      return !fieldValue || fieldValue === '' || fieldValue === null || fieldValue === undefined;
    
    case 'is_not_empty':
      return fieldValue && fieldValue !== '' && fieldValue !== null && fieldValue !== undefined;
    
    case 'greater_than':
      return Number(fieldValue) > Number(condition.value);
    
    case 'less_than':
      return Number(fieldValue) < Number(condition.value);
    
    default:
      logger.warn(`Unknown condition operator: ${condition.operator}`);
      return false;
  }
}

/**
 * Get field value from webhook data
 */
function getFieldValue(field: string, webhookData: ProcessedWebhookData): any {
  switch (field) {
    case 'email':
      return webhookData.subscriberEmail;
    case 'name':
      return webhookData.subscriberName;
    case 'phone':
      return webhookData.subscriberPhone;
    case 'list_id':
      return webhookData.listId;
    default:
      return webhookData.customFields[field];
  }
}

/**
 * Replace template variables in message
 */
export function replaceTemplateVariables(
  template: string,
  webhookData: ProcessedWebhookData
): string {
  let message = template;

  message = message.replace(/\{\{email\}\}/g, webhookData.subscriberEmail || '');
  message = message.replace(/\{\{name\}\}/g, webhookData.subscriberName || '');
  message = message.replace(/\{\{phone\}\}/g, webhookData.subscriberPhone || '');
  message = message.replace(/\{\{list_id\}\}/g, webhookData.listId || '');

  Object.keys(webhookData.customFields).forEach(key => {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
    message = message.replace(regex, webhookData.customFields[key] || '');
  });

  return message;
}