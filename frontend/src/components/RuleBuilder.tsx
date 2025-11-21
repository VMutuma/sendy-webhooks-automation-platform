import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Plus, Trash2, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import type { Rule, RuleCondition, RuleAction, Brand } from '../types';

const TRIGGER_TYPES = [
  { value: 'subscription', label: 'Subscription' },
  { value: 'unsubscription', label: 'Unsubscription' },
  { value: 'autoresponder_sent', label: 'Autoresponder Sent' },
  { value: 'campaign_sent', label: 'Campaign Sent' },
];

const CONDITION_OPERATORS = [
  { value: 'equals', label: 'Equals' },
  { value: 'not_equals', label: 'Not Equals' },
  { value: 'contains', label: 'Contains' },
  { value: 'not_contains', label: 'Not Contains' },
  { value: 'is_empty', label: 'Is Empty' },
  { value: 'is_not_empty', label: 'Is Not Empty' },
  { value: 'greater_than', label: 'Greater Than' },
  { value: 'less_than', label: 'Less Than' },
];

const ACTION_TYPES = [
  { value: 'beem_sms', label: '💬 SMS', color: 'bg-teal/10 text-teal-dark' },
  { value: 'beem_whatsapp', label: '💚 WhatsApp', color: 'bg-green-100 text-green-700' },
];

const MEDIA_TYPES = [
  { value: 'image', label: 'Image' },
  { value: 'document', label: 'Document' },
  { value: 'video', label: 'Video' },
];

interface Props {
  isOpen: boolean;
  onClose: () => void;
  rule: Rule | null;
  brands: Brand[];
}

export default function RuleBuilderModal({ isOpen, onClose, rule, brands }: Props) {
  const [formData, setFormData] = useState({
    brand_id: rule?.brand_id || (brands[0]?.id || 0),
    name: rule?.name || '',
    description: rule?.description || '',
    trigger_type: rule?.trigger_type || 'subscription',
    trigger_config: rule?.trigger_config || {},
    conditions: rule?.conditions || [],
    actions: rule?.actions || [],
    priority: rule?.priority || 0,
  });

  const queryClient = useQueryClient();

  useEffect(() => {
    if (rule) {
      setFormData({
        brand_id: rule.brand_id,
        name: rule.name,
        description: rule.description || '',
        trigger_type: rule.trigger_type,
        trigger_config: rule.trigger_config || {},
        conditions: rule.conditions,
        actions: rule.actions,
        priority: rule.priority,
      });
    }
  }, [rule]);

  const mutation = useMutation({
    mutationFn: (data: any) => {
      if (rule) {
        return api.put(`/rules/${rule.id}`, data);
      }
      return api.post('/rules', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
      toast.success(rule ? 'Rule updated!' : 'Rule created!');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to save rule');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.actions.length === 0) {
      toast.error('Add at least one action');
      return;
    }

    mutation.mutate(formData);
  };

  const addCondition = () => {
    setFormData({
      ...formData,
      conditions: [
        ...formData.conditions,
        { field: 'phone', operator: 'is_not_empty', value: '' },
      ],
    });
  };

  const updateCondition = (index: number, updates: Partial<RuleCondition>) => {
    const newConditions = [...formData.conditions];
    newConditions[index] = { ...newConditions[index], ...updates };
    setFormData({ ...formData, conditions: newConditions });
  };

  const removeCondition = (index: number) => {
    setFormData({
      ...formData,
      conditions: formData.conditions.filter((_, i) => i !== index),
    });
  };

  const addAction = (type: 'beem_sms' | 'beem_whatsapp') => {
    setFormData({
      ...formData,
      actions: [
        ...formData.actions,
        {
          type,
          delay_minutes: 0,
          template: '',
          ...(type === 'beem_whatsapp' && { media_url: '', media_type: 'image' }),
        },
      ],
    });
  };

  const updateAction = (index: number, updates: Partial<RuleAction>) => {
    const newActions = [...formData.actions];
    newActions[index] = { ...newActions[index], ...updates };
    setFormData({ ...formData, actions: newActions });
  };

  const removeAction = (index: number) => {
    setFormData({
      ...formData,
      actions: formData.actions.filter((_, i) => i !== index),
    });
  };

  const insertVariable = (actionIndex: number, variable: string) => {
    const action = formData.actions[actionIndex];
    updateAction(actionIndex, {
      template: action.template + `{{${variable}}}`,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
            onClick={onClose}
          >
            <div
              className="bg-white rounded-xl shadow-xl max-w-4xl w-full my-8 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gradient-to-br from-teal to-teal-dark rounded-lg">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {rule ? 'Edit Rule' : 'Create New Rule'}
                  </h2>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
                  <X className="w-6 h-6 text-gray-600" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {/* Basic Info */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Basic Information</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Rule Name *
                      </label>
                      <input
                        type="text"
                        required
                        className="input-field"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Welcome SMS Campaign"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Brand *
                      </label>
                      <select
                        required
                        className="input-field"
                        value={formData.brand_id}
                        onChange={(e) => setFormData({ ...formData, brand_id: Number(e.target.value) })}
                      >
                        {brands.map((brand) => (
                          <option key={brand.id} value={brand.id}>
                            {brand.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description (optional)
                    </label>
                    <textarea
                      className="input-field"
                      rows={2}
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Brief description of what this rule does..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Trigger Type *
                      </label>
                      <select
                        required
                        className="input-field"
                        value={formData.trigger_type}
                        onChange={(e) => setFormData({ ...formData, trigger_type: e.target.value as any })}
                      >
                        {TRIGGER_TYPES.map((type) => (
                          <option key={type.value} value={type.value}>
                            {type.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Priority
                      </label>
                      <input
                        type="number"
                        className="input-field"
                        value={formData.priority}
                        onChange={(e) => setFormData({ ...formData, priority: Number(e.target.value) })}
                        min="0"
                      />
                      <p className="text-xs text-gray-500 mt-1">Higher priority rules execute first</p>
                    </div>
                  </div>
                </div>

                {/* Conditions */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900">Conditions</h3>
                    <button
                      type="button"
                      onClick={addCondition}
                      className="btn-secondary text-sm"
                    >
                      <Plus className="w-4 h-4" />
                      Add Condition
                    </button>
                  </div>

                  {formData.conditions.length === 0 ? (
                    <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                      <p className="text-gray-600">No conditions - rule will match all triggers</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {formData.conditions.map((condition, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg"
                        >
                          <input
                            type="text"
                            className="input-field flex-1"
                            value={condition.field}
                            onChange={(e) => updateCondition(index, { field: e.target.value })}
                            placeholder="field name (e.g., phone, email, custom_country)"
                          />
                          <select
                            className="input-field w-48"
                            value={condition.operator}
                            onChange={(e) => updateCondition(index, { operator: e.target.value as any })}
                          >
                            {CONDITION_OPERATORS.map((op) => (
                              <option key={op.value} value={op.value}>
                                {op.label}
                              </option>
                            ))}
                          </select>
                          {!['is_empty', 'is_not_empty'].includes(condition.operator) && (
                            <input
                              type="text"
                              className="input-field flex-1"
                              value={condition.value || ''}
                              onChange={(e) => updateCondition(index, { value: e.target.value })}
                              placeholder="value"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => removeCondition(index)}
                            className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-5 h-5 text-red-600" />
                          </button>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900">Actions *</h3>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => addAction('beem_sms')}
                        className="btn-secondary text-sm"
                      >
                        <Plus className="w-4 h-4" />
                        Add SMS
                      </button>
                      <button
                        type="button"
                        onClick={() => addAction('beem_whatsapp')}
                        className="btn-secondary text-sm"
                      >
                        <Plus className="w-4 h-4" />
                        Add WhatsApp
                      </button>
                    </div>
                  </div>

                  {formData.actions.length === 0 ? (
                    <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                      <p className="text-gray-600">No actions yet - add SMS or WhatsApp action</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {formData.actions.map((action, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 20 }}
                          className="p-4 border-2 border-gray-200 rounded-lg space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className={`badge text-sm ${
                              action.type === 'beem_sms' ? 'badge-teal' : 'badge-success'
                            }`}>
                              {action.type === 'beem_sms' ? '💬 SMS' : '💚 WhatsApp'}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeAction(index)}
                              className="p-1 hover:bg-red-100 rounded transition-colors"
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </button>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Delay (minutes)
                            </label>
                            <input
                              type="number"
                              required
                              min="0"
                              className="input-field"
                              value={action.delay_minutes}
                              onChange={(e) => updateAction(index, { delay_minutes: Number(e.target.value) })}
                              placeholder="0 for immediate"
                            />
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <label className="block text-sm font-medium text-gray-700">
                                Message Template *
                              </label>
                              <div className="flex gap-1">
                                {['name', 'email', 'phone'].map((v) => (
                                  <button
                                    key={v}
                                    type="button"
                                    onClick={() => insertVariable(index, v)}
                                    className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded transition-colors"
                                  >
                                    {`{{${v}}}`}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <textarea
                              required
                              className="input-field"
                              rows={3}
                              value={action.template}
                              onChange={(e) => updateAction(index, { template: e.target.value })}
                              placeholder="Welcome {{name}}! Thanks for subscribing."
                            />
                            <p className="text-xs text-gray-500 mt-1">
                              Use variables: {`{{name}}, {{email}}, {{phone}}, {{custom_*}}`}
                            </p>
                          </div>

                          {action.type === 'beem_whatsapp' && (
                            <>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                  Media URL (optional)
                                </label>
                                <input
                                  type="url"
                                  className="input-field"
                                  value={action.media_url || ''}
                                  onChange={(e) => updateAction(index, { media_url: e.target.value })}
                                  placeholder="https://example.com/image.jpg"
                                />
                              </div>

                              {action.media_url && (
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Media Type
                                  </label>
                                  <select
                                    className="input-field"
                                    value={action.media_type || 'image'}
                                    onChange={(e) => updateAction(index, { media_type: e.target.value as any })}
                                  >
                                    {MEDIA_TYPES.map((type) => (
                                      <option key={type.value} value={type.value}>
                                        {type.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}
                            </>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Submit */}
                <div className="flex gap-3 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={mutation.isPending}
                    className="flex-1 btn-primary"
                  >
                    {mutation.isPending ? 'Saving...' : rule ? 'Update Rule' : 'Create Rule'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}