'use client';



import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Plus, Edit2, Trash2, Tag, Percent, DollarSign, Calendar, ToggleLeft, ToggleRight, X, Save, Loader2, Copy, Check, Download } from 'lucide-react';
import {
    DashboardPageWrapper,
    DashboardPageHeader,
    DashboardCard,
    DashboardButton,
    DashboardEmptyState,
    DashboardBadge
} from '@/components/DashboardUI';
import nextDynamic from 'next/dynamic';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useDisableScroll } from '@/hooks/useDisableScroll';
import { CouponsSkeleton } from '@/components/skeletons/CouponsSkeleton';

const ConfirmationModal = nextDynamic(() => import('@/components/ConfirmationModal').then(mod => mod.ConfirmationModal));

interface Coupon {
    id: string;
    code: string;
    description: string | null;
    discount_type: 'percentage' | 'fixed';
    discount_value: number;
    min_order_value: number;
    max_discount: number | null;
    max_uses: number | null;
    used_count: number;
    is_active: boolean;
    valid_from: string;
    valid_until: string | null;
    created_at: string;
}

const defaultCoupon: Partial<Coupon> = {
    code: '',
    description: '',
    discount_type: 'percentage',
    discount_value: 10,
    min_order_value: 0,
    max_discount: null,
    max_uses: null,
    is_active: true,
    valid_from: new Date().toISOString().split('T')[0],
    valid_until: null,
};

export default function CouponsPage() {
    const { user, loading: authLoading } = useAuth();
    const queryClient = useQueryClient();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCoupon, setEditingCoupon] = useState<Partial<Coupon> | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [copiedStates, setCopiedStates] = useState<{ [key: string]: boolean }>({});
    const [error, setError] = useState('');

    // Filter State
    const [filterStatus, setFilterStatus] = useState<'active' | 'inactive'>('active');

    // Disable body scroll when modal is open
    useDisableScroll(isModalOpen);

    const isAdmin = user && ['team.celvix@gmail.com', 'viewnvibecafe@gmail.com'].includes(user.email || '');

    const { data: coupons = [], isLoading: isCouponsLoading } = useQuery({
        queryKey: ['coupons'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('coupons')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data as Coupon[];
        },
        enabled: !!user && !!isAdmin,
    });

    // Mutations
    const saveMutation = useMutation({
        mutationFn: async (couponData: any) => {
            if (editingCoupon?.id) {
                const { error } = await supabase
                    .from('coupons')
                    .update({ ...couponData, updated_at: new Date().toISOString() })
                    .eq('id', editingCoupon.id);
                if (error) throw error;
            } else {
                const { error } = await supabase
                    .from('coupons')
                    .insert([couponData]);
                if (error) throw error;
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['coupons'] });
            setIsModalOpen(false);
            setEditingCoupon(null);
        },
        onError: (err: any) => {
            setError(err.message || 'Failed to save coupon');
            console.error('Error saving coupon:', err);
        }
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: string) => {
            const { error } = await supabase.from('coupons').delete().eq('id', id);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['coupons'] });
            setDeleteId(null);
        },
        onError: (err: any) => {
            console.error('Error deleting coupon:', err);
        }
    });

    const toggleActiveMutation = useMutation({
        mutationFn: async (coupon: Coupon) => {
            const { error } = await supabase
                .from('coupons')
                .update({ is_active: !coupon.is_active, updated_at: new Date().toISOString() })
                .eq('id', coupon.id);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['coupons'] });
        },
        onError: (err: any) => {
            console.error('Error toggling coupon:', err);
        }
    });

    const handleSave = async () => {
        if (!editingCoupon) return;
        setError('');

        const couponData = {
            code: editingCoupon.code?.toUpperCase().trim(),
            description: editingCoupon.description || null,
            discount_type: editingCoupon.discount_type,
            discount_value: Number(editingCoupon.discount_value),
            min_order_value: Number(editingCoupon.min_order_value) || 0,
            max_discount: editingCoupon.max_discount ? Number(editingCoupon.max_discount) : null,
            max_uses: editingCoupon.max_uses ? Number(editingCoupon.max_uses) : null,
            is_active: editingCoupon.is_active ?? true,
            valid_from: editingCoupon.valid_from,
            valid_until: editingCoupon.valid_until || null,
        };

        if (!couponData.code) {
            setError('Coupon code is required');
            return;
        }

        saveMutation.mutate(couponData);
    };

    const handleDelete = (id: string) => {
        setDeleteId(id);
    };

    const confirmDelete = async () => {
        if (deleteId) {
            deleteMutation.mutate(deleteId);
        }
    };

    const handleToggleActive = async (coupon: Coupon) => {
        toggleActiveMutation.mutate(coupon);
    };

    const copyCode = async (code: string, id: string) => {
        try {
            await navigator.clipboard.writeText(code);
            setCopiedStates(prev => ({ ...prev, [id]: true }));
            setTimeout(() => {
                setCopiedStates(prev => ({ ...prev, [id]: false }));
            }, 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    };

    const openCreateModal = () => {
        setEditingCoupon({ ...defaultCoupon });
        setError('');
        setIsModalOpen(true);
    };

    const openEditModal = (coupon: Coupon) => {
        setEditingCoupon({
            ...coupon,
            valid_from: coupon.valid_from?.split('T')[0] || '',
            valid_until: coupon.valid_until?.split('T')[0] || '',
        });
        setError('');
        setIsModalOpen(true);
    };

    const filteredCoupons = coupons.filter(coupon =>
        filterStatus === 'active' ? coupon.is_active : !coupon.is_active
    );

    if (authLoading || (isAdmin && isCouponsLoading)) {
        return <CouponsSkeleton />;
    }

    if (!isAdmin) {
        return (
            <DashboardPageWrapper>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <p className="text-gray-500">Access Denied</p>
                </div>
            </DashboardPageWrapper>
        );
    }

    return (
        <DashboardPageWrapper>
            <DashboardPageHeader
                title="Coupons"
                description="Create and manage discount coupons for your customers"
                icon={Tag}
                actions={
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => {
                                const headers = ['Code', 'Description', 'Discount Type', 'Discount Value', 'Min Order', 'Max Discount', 'Max Uses', 'Used Count', 'Active', 'Valid From', 'Valid Until'];
                                const rows = coupons.map(c => [
                                    c.code,
                                    (c.description || '').replace(/"/g, '""'),
                                    c.discount_type,
                                    String(c.discount_value),
                                    String(c.min_order_value || 0),
                                    c.max_discount ? String(c.max_discount) : '',
                                    c.max_uses ? String(c.max_uses) : '',
                                    String(c.used_count || 0),
                                    c.is_active ? 'Yes' : 'No',
                                    c.valid_from?.split('T')[0] || '',
                                    c.valid_until?.split('T')[0] || ''
                                ]);
                                const csvContent = [headers.join(','), ...rows.map(row => row.map(cell => `"${cell}"`).join(','))].join('\n');
                                const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
                                const url = URL.createObjectURL(blob);
                                const link = document.createElement('a');
                                link.href = url;
                                link.download = `coupons-export-${new Date().toISOString().split('T')[0]}.csv`;
                                link.click();
                                URL.revokeObjectURL(url);
                            }}
                            className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors"
                        >
                            <Download className="h-4 w-4" />
                            <span className="hidden sm:inline">Export</span>
                        </button>
                        <DashboardButton onClick={openCreateModal} icon={Plus}>
                            Create Coupon
                        </DashboardButton>
                    </div>
                }
            />

            {/* Filter Toggle Switch */}
            <div className="flex justify-start mb-6">
                <div className="bg-gray-100 p-1 rounded-xl flex items-center shadow-sm border border-gray-200 relative">
                    {/* Animated Sliding Pill */}
                    <div
                        className="absolute top-1 bottom-1 bg-white rounded-lg shadow-sm transition-all duration-300 ease-out"
                        style={{
                            width: 'calc(50% - 2px)',
                            left: filterStatus === 'active' ? '4px' : 'calc(50% + 2px)',
                        }}
                    />
                    <button
                        onClick={() => setFilterStatus('active')}
                        className={`relative z-10 px-6 py-2 rounded-lg text-sm font-semibold transition-colors duration-200 ${filterStatus === 'active'
                            ? 'text-gray-900'
                            : 'text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        Active
                    </button>
                    <button
                        onClick={() => setFilterStatus('inactive')}
                        className={`relative z-10 px-6 py-2 rounded-lg text-sm font-semibold transition-colors duration-200 ${filterStatus === 'inactive'
                            ? 'text-gray-900'
                            : 'text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        Inactive
                    </button>
                </div>
            </div>

            {filteredCoupons.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                    <div className="bg-gray-50 p-4 rounded-full mb-4">
                        <Tag className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-1">No {filterStatus} coupons found</h3>
                    <p className="text-gray-500 text-sm mb-6">
                        {filterStatus === 'active' ? "You don't have any active coupons currently." : "You don't have any inactive coupons."}
                    </p>
                    {filterStatus === 'active' && (
                        <DashboardButton onClick={openCreateModal} icon={Plus}>
                            Create New Coupon
                        </DashboardButton>
                    )}
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {filteredCoupons.map((coupon) => (
                        <DashboardCard
                            key={coupon.id}
                            hover
                            className={`flex flex-col h-full ${!coupon.is_active ? 'opacity-80 bg-gray-50/50' : ''}`}
                        >
                            {/* Header */}
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2.5 rounded-xl ${coupon.discount_type === 'percentage' ? 'bg-purple-50' : 'bg-green-50'}`}>
                                        {coupon.discount_type === 'percentage' ? (
                                            <Percent className="h-5 w-5 text-purple-600" />
                                        ) : (
                                            <DollarSign className="h-5 w-5 text-green-600" />
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-lg text-gray-800 font-mono">{coupon.code}</h3>
                                        <p className="text-xs text-gray-500">
                                            {coupon.discount_type === 'percentage'
                                                ? `${coupon.discount_value}% off`
                                                : `₹${coupon.discount_value} off`}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleToggleActive(coupon)}
                                    className="text-gray-400 hover:text-gray-600 transition-colors"
                                    title={coupon.is_active ? 'Deactivate' : 'Activate'}
                                >
                                    {coupon.is_active ? (
                                        <ToggleRight className="h-6 w-6 text-emerald-500" />
                                    ) : (
                                        <ToggleLeft className="h-6 w-6" />
                                    )}
                                </button>
                            </div>

                            {/* Content - grows to fill available space */}
                            <div className="flex-1">
                                <p className="text-sm text-gray-600 mb-3 min-h-[40px]">
                                    {coupon.description || <span className="text-gray-400 italic">No description</span>}
                                </p>

                                <div className="flex flex-wrap gap-2">
                                    {coupon.min_order_value > 0 && (
                                        <DashboardBadge>Min ₹{coupon.min_order_value}</DashboardBadge>
                                    )}
                                    {coupon.max_discount && (
                                        <DashboardBadge>Max ₹{coupon.max_discount}</DashboardBadge>
                                    )}
                                    {coupon.max_uses && (
                                        <DashboardBadge variant={coupon.used_count >= coupon.max_uses ? 'danger' : 'default'}>
                                            {coupon.used_count}/{coupon.max_uses} uses
                                        </DashboardBadge>
                                    )}
                                    {coupon.valid_until && (
                                        <DashboardBadge variant="info">
                                            <Calendar className="h-3 w-3 mr-1" />
                                            {new Date(coupon.valid_until).toLocaleDateString()}
                                        </DashboardBadge>
                                    )}
                                </div>
                            </div>

                            {/* Footer - always at bottom */}
                            <div className="flex gap-2 pt-3 mt-4 border-t border-gray-100">
                                <DashboardButton
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => copyCode(coupon.code, coupon.id)}
                                    icon={copiedStates[coupon.id] ? Check : Copy}
                                    className={`flex-1 ${copiedStates[coupon.id] ? 'text-green-600 bg-green-50' : 'hover:!text-blue-600 hover:!bg-blue-50'}`}
                                >
                                    {copiedStates[coupon.id] ? 'Copied' : 'Copy'}
                                </DashboardButton>
                                <DashboardButton
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => openEditModal(coupon)}
                                    icon={Edit2}
                                    className="flex-1"
                                >
                                    Edit
                                </DashboardButton>
                                <DashboardButton
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDelete(coupon.id)}
                                    icon={Trash2}
                                    className="flex-1 hover:!text-red-600 hover:!bg-red-50"
                                >
                                    Delete
                                </DashboardButton>
                            </div>
                        </DashboardCard>
                    ))}
                </div>
            )}

            {/* Modal */}
            {isModalOpen && editingCoupon && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between p-5 border-b sticky top-0 bg-white z-10 rounded-t-2xl">
                            <h2 className="text-xl font-bold text-gray-800">
                                {editingCoupon.id ? 'Edit Coupon' : 'Create Coupon'}
                            </h2>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="p-5 space-y-4">
                            {error && (
                                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                                    {error}
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Coupon Code *
                                </label>
                                <input
                                    type="text"
                                    value={editingCoupon.code || ''}
                                    onChange={(e) => setEditingCoupon({ ...editingCoupon, code: e.target.value.toUpperCase() })}
                                    placeholder="e.g., SAVE20"
                                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 font-mono uppercase focus:ring-2 focus:ring-senoa-green focus:border-transparent outline-none transition-all"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Description
                                </label>
                                <input
                                    type="text"
                                    value={editingCoupon.description || ''}
                                    onChange={(e) => setEditingCoupon({ ...editingCoupon, description: e.target.value })}
                                    placeholder="e.g., 20% off on all orders"
                                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-senoa-green focus:border-transparent outline-none transition-all"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                        Discount Type
                                    </label>
                                    <select
                                        value={editingCoupon.discount_type}
                                        onChange={(e) => setEditingCoupon({ ...editingCoupon, discount_type: e.target.value as 'percentage' | 'fixed' })}
                                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-senoa-green focus:border-transparent outline-none transition-all bg-white"
                                    >
                                        <option value="percentage">Percentage (%)</option>
                                        <option value="fixed">Fixed Amount (₹)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                        Discount Value *
                                    </label>
                                    <input
                                        type="number"
                                        value={editingCoupon.discount_value || ''}
                                        onChange={(e) => setEditingCoupon({ ...editingCoupon, discount_value: Number(e.target.value) })}
                                        placeholder="e.g., 20"
                                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-senoa-green focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                        Min Order Value
                                    </label>
                                    <input
                                        type="number"
                                        value={editingCoupon.min_order_value || ''}
                                        onChange={(e) => setEditingCoupon({ ...editingCoupon, min_order_value: Number(e.target.value) })}
                                        placeholder="0"
                                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-senoa-green focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                        Max Discount (₹)
                                    </label>
                                    <input
                                        type="number"
                                        value={editingCoupon.max_discount || ''}
                                        onChange={(e) => setEditingCoupon({ ...editingCoupon, max_discount: e.target.value ? Number(e.target.value) : null })}
                                        placeholder="No limit"
                                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-senoa-green focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Max Uses
                                </label>
                                <input
                                    type="number"
                                    value={editingCoupon.max_uses || ''}
                                    onChange={(e) => setEditingCoupon({ ...editingCoupon, max_uses: e.target.value ? Number(e.target.value) : null })}
                                    placeholder="Unlimited"
                                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-senoa-green focus:border-transparent outline-none transition-all"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                        Valid From
                                    </label>
                                    <input
                                        type="date"
                                        value={editingCoupon.valid_from?.split('T')[0] || ''}
                                        onChange={(e) => setEditingCoupon({ ...editingCoupon, valid_from: e.target.value })}
                                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-senoa-green focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                        Valid Until
                                    </label>
                                    <input
                                        type="date"
                                        value={editingCoupon.valid_until || ''}
                                        onChange={(e) => setEditingCoupon({ ...editingCoupon, valid_until: e.target.value || null })}
                                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-senoa-green focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
                                <button
                                    type="button"
                                    onClick={() => setEditingCoupon({ ...editingCoupon, is_active: !editingCoupon.is_active })}
                                    className="flex items-center gap-2"
                                >
                                    {editingCoupon.is_active ? (
                                        <ToggleRight className="h-6 w-6 text-emerald-500" />
                                    ) : (
                                        <ToggleLeft className="h-6 w-6 text-gray-400" />
                                    )}
                                    <span className="text-sm font-medium text-gray-700">
                                        {editingCoupon.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </button>
                            </div>
                        </div>

                        <div className="flex gap-3 p-5 border-t bg-gray-50 rounded-b-2xl">
                            <DashboardButton
                                variant="outline"
                                onClick={() => setIsModalOpen(false)}
                                className="flex-1"
                            >
                                Cancel
                            </DashboardButton>
                            <DashboardButton
                                onClick={handleSave}
                                disabled={saveMutation.isPending}
                                icon={saveMutation.isPending ? Loader2 : Save}
                                className={`flex-1 ${saveMutation.isPending ? '[&>svg]:animate-spin' : ''}`}
                            >
                                {editingCoupon.id ? 'Update' : 'Create'}
                            </DashboardButton>
                        </div>
                    </div>
                </div>
            )}
            <ConfirmationModal
                isOpen={!!deleteId}
                onClose={() => setDeleteId(null)}
                onConfirm={confirmDelete}
                title="Delete Coupon"
                message="Are you sure you want to delete this coupon? This action cannot be undone."
            />
        </DashboardPageWrapper>
    );
}
