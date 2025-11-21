import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, Copy, Check, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import type { Brand } from '../types';

export default function Brands() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const { data: brands = [], isLoading } = useQuery({
    queryKey: ['brands'],
    queryFn: async () => {
      const res = await api.get('/brands');
      return res.data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/brands/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brands'] });
      toast.success('Brand deleted successfully');
    },
    onError: () => {
      toast.error('Failed to delete brand');
    },
  });

  const copyWebhookUrl = async (brandId: number) => {
    try {
      const res = await api.get(`/brands/${brandId}/webhook-url`);
      const webhookUrl = res.data.data.webhook_url;
      await navigator.clipboard.writeText(webhookUrl);
      setCopiedId(brandId);
      toast.success('Webhook URL copied!');
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      toast.error('Failed to copy webhook URL');
    }
  };

  const handleEdit = (brand: Brand) => {
    setEditingBrand(brand);
    setIsModalOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this brand?')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Brands</h1>
          <p className="text-gray-600 mt-1">Manage your Sendy brands and webhook URLs</p>
        </div>
        <button
          onClick={() => {
            setEditingBrand(null);
            setIsModalOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-5 h-5" />
          Add Brand
        </button>
      </div>

      {/* Brands Grid */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block w-8 h-8 border-4 border-teal border-t-transparent rounded-full animate-spin" />
        </div>
      ) : brands.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card text-center py-12"
        >
          <Plus className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No brands yet</h3>
          <p className="text-gray-600 mb-4">Get started by adding your first Sendy brand</p>
          <button
            onClick={() => {
              setEditingBrand(null);
              setIsModalOpen(true);
            }}
            className="btn-primary mx-auto"
          >
            <Plus className="w-5 h-5" />
            Add Your First Brand
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {brands.map((brand: Brand, index: number) => (
            <motion.div
              key={brand.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="card group hover:shadow-lg transition-all duration-200"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-900">{brand.name}</h3>
                  <p className="text-sm text-gray-600 font-mono mt-1">/{brand.slug}</p>
                </div>
                <span className={`badge ${brand.is_active ? 'badge-success' : 'badge-danger'}`}>
                  {brand.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="space-y-3 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <ExternalLink className="w-4 h-4" />
                  <a 
                    href={brand.sendy_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="hover:text-teal truncate"
                  >
                    {brand.sendy_url}
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => copyWebhookUrl(brand.id)}
                  className="flex-1 btn-secondary text-sm"
                >
                  {copiedId === brand.id ? (
                    <>
                      <Check className="w-4 h-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy Webhook
                    </>
                  )}
                </button>
                <button
                  onClick={() => handleEdit(brand)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <Edit className="w-4 h-4 text-gray-600" />
                </button>
                <button
                  onClick={() => handleDelete(brand.id)}
                  className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4 text-red-600" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Modal */}
      <BrandModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingBrand(null);
        }}
        brand={editingBrand}
      />
    </div>
  );
}

function BrandModal({ 
  isOpen, 
  onClose, 
  brand 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  brand: Brand | null;
}) {
  const [formData, setFormData] = useState({
    name: brand?.name || '',
    slug: brand?.slug || '',
    sendy_url: brand?.sendy_url || '',
    sendy_api_key: brand?.sendy_api_key || '',
  });

  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (data: any) => {
      if (brand) {
        return api.put(`/brands/${brand.id}`, data);
      }
      return api.post('/brands', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brands'] });
      toast.success(brand ? 'Brand updated!' : 'Brand created!');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to save brand');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(formData);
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
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={onClose}
          >
            <div
              className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                {brand ? 'Edit Brand' : 'Add New Brand'}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Brand Name
                  </label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="My E-commerce Store"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Slug (URL-friendly)
                  </label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                    placeholder="ecommerce-store"
                  />
                  <p className="text-xs text-gray-500 mt-1">Used in webhook URL</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Sendy URL
                  </label>
                  <input
                    type="url"
                    required
                    className="input-field"
                    value={formData.sendy_url}
                    onChange={(e) => setFormData({ ...formData, sendy_url: e.target.value })}
                    placeholder="https://sendy.yourdomain.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Sendy API Key (optional)
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    value={formData.sendy_api_key}
                    onChange={(e) => setFormData({ ...formData, sendy_api_key: e.target.value })}
                    placeholder="Enter Sendy API key"
                  />
                </div>

                <div className="flex gap-3 pt-4">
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
                    {mutation.isPending ? 'Saving...' : brand ? 'Update' : 'Create'}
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