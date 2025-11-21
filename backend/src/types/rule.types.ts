export type TriggerType = 
  | 'subscription' 
  | 'unsubscription' 
  | 'autoresponder_sent' 
  | 'campaign_sent';

export type ConditionOperator = 
  | 'equals' 
  | 'not_equals' 
  | 'contains' 
  | 'not_contains'
  | 'is_empty' 
  | 'is_not_empty'
  | 'greater_than'
  | 'less_than';

export interface TriggerConfig {
  list_id?: string;
  autoresponder_number?: number;
  campaign_id?: string;
}

export interface RuleCondition {
  field: string;
  operator: ConditionOperator;
  value?: any;
}

export type ActionType = 'beem_sms' | 'beem_whatsapp';

export interface RuleAction {
  type: ActionType;
  delay_minutes: number;
  template: string;
  // WhatsApp specific (optional)
  media_url?: string;
  media_type?: 'image' | 'document' | 'video';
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
  created_at: Date;
  updated_at: Date;
}

export interface CreateRuleDto {
  brand_id: number;
  name: string;
  description?: string;
  trigger_type: TriggerType;
  trigger_config?: TriggerConfig;
  conditions?: RuleCondition[];
  actions: RuleAction[];
  priority?: number;
}

export interface UpdateRuleDto {
  name?: string;
  description?: string;
  is_enabled?: boolean;
  trigger_type?: TriggerType;
  trigger_config?: TriggerConfig;
  conditions?: RuleCondition[];
  actions?: RuleAction[];
  priority?: number;
}