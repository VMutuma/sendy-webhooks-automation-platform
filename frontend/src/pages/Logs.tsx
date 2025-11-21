import { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Search, Filter, Download, Eye } from 'lucide-react';
import { format } from 'date-fns';
import api from '../lib/api';
import type { ExecutionLog } from '../types';

export default function Logs() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedLog, setSelectedLog] = useState<ExecutionLog | null>(null);

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['logs'],
    queryFn: async () => {
      const res = await api.get('/logs?limit=100');
      return res.data.data || [];
    },
  });

  const filteredLogs = logs.filter((log: ExecutionLog) => {
    const matchesSearch = 
      log.subscriber_email.toLowerCase().includes(search.toLowerCase()) ||
      log.subscriber_phone?.toLowerCase().includes(search.toLowerCase()) ||
      log.subscriber_name?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === 'all' || log.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      delivered: 'badge-success',
      sent: 'badge-info',
      queued: 'badge-warning',
      pending: 'badge-warning',
      failed: 'badge-danger',
      bounced: 'badge-danger',
    };
    return colors[status] || 'badge-info';
  };

  const exportCSV = () => {
    const headers = ['Date', 'Email', 'Phone', 'Type', 'Status', 'Message'];
    const rows = filteredLogs.map((log: ExecutionLog) => [
      format(new Date(log.triggered_at), 'yyyy-MM-dd HH:mm:ss'),
      log.subscriber_email,
      log.subscriber_phone || '',
      log.action_type,
      log.status,
      log.message_content || '',
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `execution-logs-${Date.now()}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Execution Logs</h1>
          <p className="text-gray-600 mt-1">Track all your automation executions</p>
        </div>
        <button onClick={exportCSV} className="btn-secondary">
          <Download className="w-5 h-5" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by email, phone, or name..."
              className="input-field pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-600" />
            <select
              className="input-field"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="delivered">Delivered</option>
              <option value="sent">Sent</option>
              <option value="queued">Queued</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="bounced">Bounced</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-4 text-sm">
          <span className="text-gray-600">
            Showing {filteredLogs.length} of {logs.length} logs
          </span>
        </div>
      </div>

      {/* Logs Table */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block w-8 h-8 border-4 border-teal border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-600">No logs found</p>
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Date & Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Subscriber
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Retries
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredLogs.map((log: ExecutionLog, index: number) => (
                  <motion.tr
                    key={log.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: index * 0.02 }}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {format(new Date(log.triggered_at), 'MMM dd, yyyy HH:mm')}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <p className="font-medium text-gray-900">{log.subscriber_email}</p>
                        {log.subscriber_phone && (
                          <p className="text-gray-500">{log.subscriber_phone}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="badge badge-teal">
                        {log.action_type.replace('beem_', '').toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`badge ${getStatusColor(log.status)}`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {log.retry_count > 0 && (
                        <span className="text-yellow-600">
                          {log.retry_count} {log.retry_count === 1 ? 'retry' : 'retries'}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="text-teal hover:text-teal-dark font-medium flex items-center gap-1"
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Log Details Modal */}
      {selectedLog && (
        <LogDetailsModal
          log={selectedLog}
          onClose={() => setSelectedLog(null)}
        />
      )}
    </div>
  );
}

function LogDetailsModal({ log, onClose }: { log: ExecutionLog; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 relative z-10"
      >
        <h3 className="text-2xl font-bold text-gray-900 mb-4">Execution Details</h3>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Email</label>
              <p className="text-gray-900">{log.subscriber_email}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Phone</label>
              <p className="text-gray-900">{log.subscriber_phone || 'N/A'}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Action Type</label>
              <p className="text-gray-900">{log.action_type}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Status</label>
              <span className={`badge ${
                log.status === 'delivered' ? 'badge-success' :
                log.status === 'sent' ? 'badge-info' :
                log.status === 'failed' ? 'badge-danger' :
                'badge-warning'
              }`}>
                {log.status}
              </span>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Triggered At</label>
              <p className="text-gray-900">
                {format(new Date(log.triggered_at), 'MMM dd, yyyy HH:mm:ss')}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Retry Count</label>
              <p className="text-gray-900">{log.retry_count}</p>
            </div>
          </div>

          {log.message_content && (
            <div>
              <label className="text-sm font-medium text-gray-700">Message</label>
              <div className="mt-1 p-3 bg-gray-50 rounded-lg">
                <p className="text-gray-900 whitespace-pre-wrap">{log.message_content}</p>
              </div>
            </div>
          )}

          {log.beem_message_id && (
            <div>
              <label className="text-sm font-medium text-gray-700">Beem Message ID</label>
              <p className="text-gray-900 font-mono text-sm">{log.beem_message_id}</p>
            </div>
          )}

          {log.error_message && (
            <div>
              <label className="text-sm font-medium text-gray-700">Error Message</label>
              <div className="mt-1 p-3 bg-red-50 rounded-lg">
                <p className="text-red-700">{log.error_message}</p>
              </div>
            </div>
          )}

          {log.response_data && (
            <div>
              <label className="text-sm font-medium text-gray-700">API Response</label>
              <pre className="mt-1 p-3 bg-gray-50 rounded-lg text-xs overflow-x-auto">
                {JSON.stringify(log.response_data, null, 2)}
              </pre>
            </div>
          )}
        </div>

        <div className="mt-6">
          <button onClick={onClose} className="btn-primary w-full">
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
}