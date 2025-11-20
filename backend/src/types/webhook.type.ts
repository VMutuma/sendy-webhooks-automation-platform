export type WebhookEventType = 
  | 'subscription' 
  | 'unsubscription' 
  | 'autoresponder_sent' 
  | 'campaign_sent';

export interface SendyWebhookPayload {
  event: WebhookEventType;
  list_id?: string;
  email: string;
  name?: string;
  phone?: string;
  autoresponder_number?: number;
  campaign_id?: string;
  [key: string]: any; // For custom fields
}

export interface ProcessedWebhookData {
  brandId: number;
  brandSlug: string;
  event: WebhookEventType;
  subscriberEmail: string;
  subscriberName?: string;
  subscriberPhone?: string;
  listId?: string;
  autoresponderNumber?: number;
  campaignId?: string;
  customFields: Record<string, any>;
}