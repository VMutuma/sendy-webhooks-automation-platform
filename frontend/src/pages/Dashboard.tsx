import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { MessageSquare, Send, CheckCircle, XCircle, TrendingUp, Clock } from 'lucide-react';
import api from '../lib/api';

interface Stats {
  total_sent: number;
  total_delivered: number;
  total_failed: number;
  delivery_rate: number;
  total_brands: number;
  total_rules: number;
  active_rules: number;
}

const StatCard = ({ 
  icon: Icon, 
  label, 
  value, 
  color, 
  delay 
}: { 
  icon: any; 
  label: string; 
  value: string | number; 
  color: string; 
  delay: number;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3, delay }}
    className="stat-card"
  >
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-gray-600 mb-1">{label}</p>
        <p className="text-3xl font-bold text-gray-900">{value}</p>
      </div>
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
    </div>
  </motion.div>
);

export default function Dashboard() {
  const { data: brands = [] } = useQuery({
    queryKey: ['brands'],
    queryFn: async () => {
      const res = await api.get('/brands');
      return res.data.data;
    },
  });

  const { data: rules = [] } = useQuery({
    queryKey: ['rules'],
    queryFn: async () => {
      const res = await api.get('/rules');
      return res.data.data;
    },
  });

  const { data: logs = [] } = useQuery({
    queryKey: ['recent-logs'],
    queryFn: async () => {
      const res = await api.get('/logs?limit=50');
      return res.data.data || [];
    },
  });

  const stats: Stats = {
    total_sent: logs.filter((log: any) => ['sent', 'delivered'].includes(log.status)).length,
    total_delivered: logs.filter((log: any) => log.status === 'delivered').length,
    total_failed: logs.filter((log: any) => log.status === 'failed').length,
    delivery_rate: logs.length > 0 
      ? Math.round((logs.filter((log: any) => log.status === 'delivered').length / logs.length) * 100)
      : 0,
    total_brands: brands.length,
    total_rules: rules.length,
    active_rules: rules.filter((r: any) => r.is_enabled).length,
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">Welcome back! Here's what's happening with your automations.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={Send}
          label="Total Sent"
          value={stats.total_sent}
          color="bg-teal/10 text-teal-dark"
          delay={0}
        />
        <StatCard
          icon={CheckCircle}
          label="Delivered"
          value={stats.total_delivered}
          color="bg-green-100 text-green-700"
          delay={0.1}
        />
        <StatCard
          icon={XCircle}
          label="Failed"
          value={stats.total_failed}
          color="bg-red-100 text-red-700"
          delay={0.2}
        />
        <StatCard
          icon={TrendingUp}
          label="Delivery Rate"
          value={`${stats.delivery_rate}%`}
          color="bg-mustard/10 text-mustard-dark"
          delay={0.3}
        />
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.4 }}
          className="card"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-teal/10 rounded-lg">
              <MessageSquare className="w-6 h-6 text-teal-dark" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.total_brands}</p>
              <p className="text-sm text-gray-600">Active Brands</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.5 }}
          className="card"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-mustard/10 rounded-lg">
              <Clock className="w-6 h-6 text-mustard-dark" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.active_rules}</p>
              <p className="text-sm text-gray-600">Active Rules</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.6 }}
          className="card"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-blue-700" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{logs.length}</p>
              <p className="text-sm text-gray-600">Recent Activity</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.7 }}
        className="card"
      >
        <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Activity</h2>
        {logs.length === 0 ? (
          <div className="text-center py-12">
            <Send className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600">No activity yet. Create your first automation!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {logs.slice(0, 5).map((log: any, index: number) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2, delay: index * 0.05 }}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${
                    log.status === 'delivered' ? 'bg-green-500' :
                    log.status === 'sent' ? 'bg-blue-500' :
                    log.status === 'failed' ? 'bg-red-500' :
                    'bg-yellow-500'
                  }`} />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{log.subscriber_email}</p>
                    <p className="text-xs text-gray-600">{log.action_type.replace('beem_', '').toUpperCase()}</p>
                  </div>
                </div>
                <span className={`badge ${
                  log.status === 'delivered' ? 'badge-success' :
                  log.status === 'sent' ? 'badge-info' :
                  log.status === 'failed' ? 'badge-danger' :
                  'badge-warning'
                }`}>
                  {log.status}
                </span>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}