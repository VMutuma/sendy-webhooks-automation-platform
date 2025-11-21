import { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Save, Zap, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';

export default function Settings() {
  const [formData, setFormData] = useState({
    api_key: '',
    api_secret: '',
    sender_name: '',
  });
  const [testing, setTesting] = useState(false);
  const queryClient = useQueryClient();

  const { data: config } = useQuery({
    queryKey: ['beem-config'],
    queryFn: async () => {
      const res = await api.get('/settings/beem');
      return res.data.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: (data: any) => api.put('/settings/beem', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['beem-config'] });
      toast.success('Settings saved successfully!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to save settings');
    },
  });

  const testConnection = async () => {
    setTesting(true);
    try {
      const res = await api.post('/settings/beem/test');
      if (res.data.success) {
        toast.success('Connection successful! ✅');
      } else {
        toast.error('Connection failed');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Connection test failed');
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600 mt-1">Configure your Beem API credentials</p>
      </div>

      {/* Current Status */}
      {config && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card"
        >
          <div className="flex items-center gap-3 mb-4">
            {config.is_configured ? (
              <CheckCircle className="w-6 h-6 text-green-600" />
            ) : (
              <XCircle className="w-6 h-6 text-red-600" />
            )}
            <h3 className="text-lg font-semibold text-gray-900">
              {config.is_configured ? 'Beem API Configured' : 'Beem API Not Configured'}
            </h3>
          </div>

          {config.is_configured && (
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-gray-600">API Key:</span>
                <code className="text-gray-900 font-mono">{config.api_key}</code>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-600">API Secret:</span>
                <code className="text-gray-900 font-mono">{config.api_secret}</code>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-600">Sender Name:</span>
                <span className="text-gray-900 font-medium">{config.sender_name}</span>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Configuration Form */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-gradient-to-br from-teal to-teal-dark rounded-lg">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900">Beem API Configuration</h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              API Key *
            </label>
            <input
              type="text"
              required
              className="input-field"
              value={formData.api_key}
              onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
              placeholder="Enter your Beem API key"
            />
            <p className="text-xs text-gray-500 mt-1">
              Get your API key from Beem dashboard
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              API Secret *
            </label>
            <input
              type="password"
              required
              className="input-field"
              value={formData.api_secret}
              onChange={(e) => setFormData({ ...formData, api_secret: e.target.value })}
              placeholder="Enter your Beem API secret"
            />
            <p className="text-xs text-gray-500 mt-1">
              Your API secret will be encrypted before storage
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Sender Name *
            </label>
            <input
              type="text"
              required
              maxLength={11}
              className="input-field"
              value={formData.sender_name}
              onChange={(e) => setFormData({ ...formData, sender_name: e.target.value })}
              placeholder="YourBrand"
            />
            <p className="text-xs text-gray-500 mt-1">
              Maximum 11 characters for SMS sender ID
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={testConnection}
              disabled={testing || !config?.is_configured}
              className="flex-1 btn-secondary"
            >
              {testing ? (
                <>
                  <div className="w-4 h-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
                  Testing...
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5" />
                  Test Connection
                </>
              )}
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="flex-1 btn-primary"
            >
              {saveMutation.isPending ? (
                'Saving...'
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  Save Configuration
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card"
        >
          <h4 className="font-semibold text-gray-900 mb-3">SMS Features</h4>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-teal rounded-full" />
              Bulk SMS sending
            </li>
            <li className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-teal rounded-full" />
              Delivery tracking
            </li>
            <li className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-teal rounded-full" />
              Template variables
            </li>
            <li className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-teal rounded-full" />
              Automatic retries
            </li>
          </ul>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card"
        >
          <h4 className="font-semibold text-gray-900 mb-3">WhatsApp Features</h4>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-green-600 rounded-full" />
              Rich text messages
            </li>
            <li className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-green-600 rounded-full" />
              Image attachments
            </li>
            <li className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-green-600 rounded-full" />
              Document sharing (PDF, etc.)
            </li>
            <li className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-green-600 rounded-full" />
              Video messages
            </li>
          </ul>
        </motion.div>
      </div>

      {/* Security Notice */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="card bg-blue-50 border-blue-200"
      >
        <div className="flex gap-3">
          <div className="flex-shrink-0">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              🔒
            </div>
          </div>
          <div>
            <h4 className="font-semibold text-gray-900 mb-1">Security & Privacy</h4>
            <p className="text-sm text-gray-600">
              Your API credentials are encrypted using AES-256-GCM before being stored in the database. 
              They are only decrypted when needed to send messages, and are never exposed in logs or responses.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}