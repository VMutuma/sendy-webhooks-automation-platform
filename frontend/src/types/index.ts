export interface Brand {
  id: number;
  name: string;
  slug: string;
  sendy_url: string;
  sendy_api_key: string | null;
  webhook_secret: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type TriggerType = 
  | 'subscription' 
  | 'unsubscription' 
  | 'autoresponder_sent' 
  | 'campaign_sent';

export type ActionType = 'beem_sms' | 'beem_whatsapp';

export type ConditionOperator = 
  | 'equals' 
  | 'not_equals' 
  | 'contains' 
  | 'not_contains'
  | 'is_empty' 
  | 'is_not_empty'
  | 'greater_than'
  | 'less_than';

export interface RuleCondition {
  field: string;
  operator: ConditionOperator;
  value?: any;
}

export interface RuleAction {
  type: ActionType;
  delay_minutes: number;
  template: string;
  media_url?: string;
  media_type?: 'image' | 'document' | 'video';
}

export interface TriggerConfig {
  list_id?: string;
  autoresponder_number?: number;
  campaign_id?: string;
}

export interface Rule {
  id: number;
  brand_id: number;
  name: string;
  description: string | null;
  is_enabled: boolean;
  trigger_type: TriggerType;
  trigger_config: TriggerConfig | null;
  conditions: RuleCondition[];
  actions: RuleAction[];
  priority: number;
  created_at: string;
  updated_at: string;
}

export interface ExecutionLog {
  id: number;
  rule_id: number;
  brand_id: number;
  triggered_at: string;
  subscriber_email: string;
  subscriber_phone: string | null;
  subscriber_name: string | null;
  action_type: string;
  status: 'pending' | 'queued' | 'sent' | 'delivered' | 'failed' | 'bounced';
  beem_message_id: string | null;
  message_content: string | null;
  response_data: any;
  error_message: string | null;
  retry_count: number;
  cost_amount: number | null;
}

export interface BeemConfig {
  api_key: string;
  api_secret: string;
  sender_name: string;
  is_configured: boolean;
}