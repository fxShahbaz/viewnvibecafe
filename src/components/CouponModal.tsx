'use client';

import { X, Tag, Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useDisableScroll } from '@/hooks/useDisableScroll';

interface DBCoupon {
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
}

const calculateDiscount = (coupon: DBCoupon, subTotal: number): number => {
    // Check minimum order
    if (coupon.min_order_value && subTotal < coupon.min_order_value) return 0;

    let discountAmount = 0;

    if (coupon.discount_type === 'fixed') {
        discountAmount = coupon.discount_value;
    } else if (coupon.discount_type === 'percentage') {
        discountAmount = subTotal * (coupon.discount_value / 100);
    }

    // Apply max discount cap if set
    if (coupon.max_discount && discountAmount > coupon.max_discount) {
        discountAmount = coupon.max_discount;
    }

    return discountAmount;
};

interface CouponModalProps {
    isOpen: boolean;
    onClose: () => void;
    onApply: (coupon: any) => void;
    subTotal: number;
}

export function CouponModal({ isOpen, onClose, onApply, subTotal }: CouponModalProps) {
    useDisableScroll(isOpen);
    const [couponCode, setCouponCode] = useState('');
    const [error, setError] = useState('');
    const [coupons, setCoupons] = useState<DBCoupon[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (isOpen) {
            fetchCoupons();
        }
    }, [isOpen]);

    const fetchCoupons = async () => {
        setLoading(true);
        try {
            const now = new Date().toISOString();
            const { data, error } = await supabase
                .from('coupons')
                .select('*')
                .eq('is_active', true)
                .or(`valid_until.is.null,valid_until.gte.${now}`)
                .lte('valid_from', now)
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Filter out coupons that have reached max uses
            const validCoupons = (data || []).filter(c =>
                !c.max_uses || c.used_count < c.max_uses
            );

            setCoupons(validCoupons);
        } catch (err) {
            console.error('Error fetching coupons:', err);
            setCoupons([]);
        } finally {
            setLoading(false);
        }
    };

    const handleApplyClick = async (coupon: DBCoupon) => {
        if (!coupon) {
            setError('Invalid coupon code.');
            return;
        }

        const calculatedDiscount = calculateDiscount(coupon, subTotal);

        if (calculatedDiscount > 0 || coupon.min_order_value === 0) {
            if (coupon.min_order_value && subTotal < coupon.min_order_value) {
                setError(`This coupon is only valid for orders above ₹${coupon.min_order_value}.`);
                return;
            }

            const appliedCoupon = {
                code: coupon.code,
                description: coupon.description || `${coupon.discount_type === 'percentage' ? coupon.discount_value + '% off' : '₹' + coupon.discount_value + ' off'}`,
                discount: (st: number) => calculateDiscount(coupon, st),
                minOrder: coupon.min_order_value,
            };

            onApply(appliedCoupon);
            setError('');
            onClose();
        } else {
            setError(`This coupon is only valid for orders above ₹${coupon.min_order_value}.`);
        }
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Search for the coupon in already fetched list or fetch from DB
        let coupon = coupons.find(c => c.code.toUpperCase() === couponCode.toUpperCase());

        if (!coupon) {
            // Try to fetch from database
            const now = new Date().toISOString();
            const { data, error } = await supabase
                .from('coupons')
                .select('*')
                .ilike('code', couponCode)
                .eq('is_active', true)
                .single();

            if (error || !data) {
                setError('Invalid coupon code.');
                return;
            }

            // Validate coupon dates
            if (data.valid_from && new Date(data.valid_from) > new Date()) {
                setError('This coupon is not yet valid.');
                return;
            }
            if (data.valid_until && new Date(data.valid_until) < new Date()) {
                setError('This coupon has expired.');
                return;
            }
            if (data.max_uses && data.used_count >= data.max_uses) {
                setError('This coupon has reached its maximum usage limit.');
                return;
            }

            coupon = data;
        }

        handleApplyClick(coupon);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex flex-col md:items-center md:justify-center justify-end">
            <div className="bg-gray-100 rounded-t-2xl md:rounded-2xl shadow-xl w-full md:max-w-md max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                <header className="p-4 bg-white rounded-t-2xl sticky top-0">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-bold">Apply Coupon</h2>
                        <button onClick={onClose}><X size={20} /></button>
                    </div>
                    <form onSubmit={handleFormSubmit} className="flex space-x-2">
                        <input
                            type="text"
                            value={couponCode}
                            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                            placeholder="Enter coupon code"
                            className="flex-grow border rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none text-xs"
                            autoCapitalize="characters"
                        />
                        <button type="submit" className="px-4 py-1.5 text-senoa-green font-bold rounded-lg border-2 border-senoa-green hover:bg-green-50 transition text-xs">
                            APPLY
                        </button>
                    </form>
                    {error && <p className="text-red-500 text-xs mt-2">{error}</p>}
                </header>
                <div className="p-4 overflow-y-auto">
                    <h3 className="text-xs font-semibold text-muted-foreground mb-3">AVAILABLE COUPONS</h3>

                    {loading ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="h-6 w-6 animate-spin text-senoa-green" />
                        </div>
                    ) : coupons.length === 0 ? (
                        <div className="text-center py-8 text-gray-500 text-sm">
                            No coupons available at the moment
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {coupons.map((coupon) => {
                                const isApplicable = !coupon.min_order_value || subTotal >= coupon.min_order_value;
                                const needed = (coupon.min_order_value || 0) - subTotal;
                                const discountText = coupon.discount_type === 'percentage'
                                    ? `${coupon.discount_value}% OFF`
                                    : `₹${coupon.discount_value} OFF`;

                                return (
                                    <div key={coupon.id} className={`bg-white rounded-lg p-3 border ${isApplicable ? '' : 'opacity-60'}`}>
                                        <div className="flex items-center justify-between mb-1">
                                            <div className="flex items-center">
                                                <Tag className="h-4 w-4 mr-2 text-senoa-green" />
                                                <span className="font-bold text-senoa-green text-sm">{coupon.code}</span>
                                            </div>
                                            <span className="text-xs font-semibold text-gray-700 bg-gray-100 px-2 py-0.5 rounded">
                                                {discountText}
                                            </span>
                                        </div>
                                        <p className="text-xs text-gray-700 mb-3 ml-6">
                                            {coupon.description || discountText}
                                            {coupon.min_order_value > 0 && ` on orders above ₹${coupon.min_order_value}`}
                                            {coupon.max_discount && ` (max ₹${coupon.max_discount})`}
                                        </p>
                                        <div className="border-t pt-2 flex justify-end">
                                            <button
                                                onClick={() => handleApplyClick(coupon)}
                                                disabled={!isApplicable}
                                                className="text-xs font-bold text-senoa-green disabled:text-gray-400"
                                            >
                                                {isApplicable ? 'APPLY' : `ADD ₹${needed.toFixed(0)} MORE`}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
