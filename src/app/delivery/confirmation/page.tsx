'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Home, MapPin, Loader2, Phone, CheckCircle, ChefHat, Bike, XCircle, X, Star, Clock, Package, ArrowRight, ArrowLeft, Copy, RefreshCw, Bell } from 'lucide-react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import dynamic from 'next/dynamic';
import { requestNotificationPermission, isNotificationSupported, isNotificationPermissionGranted } from '@/lib/notifications';

const FeedbackModal = dynamic(() => import('@/components/FeedbackModal').then(mod => mod.FeedbackModal));

interface SupabaseUser {
    id: string;
    email?: string;
}

const WhatsAppIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" {...props}>
        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.894 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.451-4.437-9.887-9.888-9.888-5.451 0-9.887 4.436-9.888 9.888.001 2.228.651 4.385 1.886 6.245l-1.254 4.585 4.703-1.233zM9.351 8.298c-.144-.346-.3-.356-.44-.362-.14-.006-.3-.008-.46-.008-.16 0-.41.06-.62.311-.21.25-.85.83-.85 2.02.001 1.191.87 2.341 1 2.491.13.15 1.76 2.67 4.25 3.73.59.25 1.05.4 1.41.52.59.21 1.12.18 1.54.11.46-.08.85-.36 1.03-.72.18-.36.18-.68.12-.76-.06-.08-.21-.13-.44-.24-.23-.11-1.36-.67-1.57-.75-.21-.08-.36-.12-.51.12-.15.24-.59.75-.73.9-.14.15-.28.17-.51.05-.23-.12-.99-.36-1.89-1.16-.7-.6-1.17-1.34-1.3-1.56-.13-.22-.02-.34.09-.44.1-.1.22-.26.33-.39.11-.12.14-.21.21-.35.07-.14.04-.26-.02-.34z" />
    </svg>
);

const OrderConfirmationPage = () => {
    const router = useRouter();
    const [orderDetails, setOrderDetails] = useState(null);
    const [status, setStatus] = useState('Awaiting Confirmation');
    const [user, setUser] = useState<SupabaseUser | null>(null);
    const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
    const [restaurantPhone, setRestaurantPhone] = useState<string>('917560090700');
    const [copied, setCopied] = useState(false);
    const [countdown, setCountdown] = useState(5);
    const [notificationPermission, setNotificationPermission] = useState<'granted' | 'denied' | 'default' | 'unsupported'>('default');

    // Request notification permission on mount
    useEffect(() => {
        if (!isNotificationSupported()) {
            setNotificationPermission('unsupported');
            return;
        }
        if (isNotificationPermissionGranted()) {
            setNotificationPermission('granted');
        } else if (Notification.permission === 'denied') {
            setNotificationPermission('denied');
        } else {
            // Auto-request permission for order updates
            requestNotificationPermission().then(granted => {
                setNotificationPermission(granted ? 'granted' : 'denied');
            });
        }
    }, []);

    // Auto-redirect to home after 3 seconds
    useEffect(() => {
        if (countdown <= 0) {
            router.push('/');
            return;
        }
        const timer = setTimeout(() => {
            setCountdown(prev => prev - 1);
        }, 1000);
        return () => clearTimeout(timer);
    }, [countdown, router]);

    useEffect(() => {
        const getSession = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            setUser(session?.user ?? null);
        };
        getSession();
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
                setUser(session?.user ?? null);
            } else if (event === 'SIGNED_OUT') {
                setUser(null);
            }
        });
        return () => subscription.unsubscribe();
    }, []);

    useEffect(() => {
        const fetchRestaurantPhone = async () => {
            try {
                const { data, error } = await supabase
                    .from('restaurant_settings')
                    .select('phone')
                    .single();
                if (!error && data?.phone) {
                    // Remove all non-digit characters (spaces, +, -, etc.)
                    const cleanPhone = data.phone.replace(/\D/g, '');
                    setRestaurantPhone(cleanPhone);
                }
            } catch (err) {
                console.error('Error fetching restaurant phone:', err);
            }
        };
        fetchRestaurantPhone();
    }, []);

    useEffect(() => {
        const getInitialOrderDetails = () => {
            if (typeof window !== 'undefined') {
                const storedDetails = localStorage.getItem('orderDetails');
                if (storedDetails) {
                    const details = JSON.parse(storedDetails);
                    setOrderDetails(details);
                }
            }
        };
        getInitialOrderDetails();
    }, []);

    useEffect(() => {
        if (!orderDetails) return;
        const setupListener = async () => {
            let orderDocId;
            if (orderDetails.guestDocId) {
                orderDocId = orderDetails.guestDocId;
            } else if (user && orderDetails.orderId) {
                const { data } = await supabase
                    .from('orders')
                    .select('id')
                    .eq('order_id', orderDetails.orderId)
                    .eq('customer->>uid', user.id)
                    .limit(1);
                if (data && data.length > 0) {
                    orderDocId = data[0].id;
                }
            }
            if (!orderDocId) return;

            const fetchOrderStatus = async () => {
                const { data: orderData, error } = await supabase
                    .from('orders')
                    .select('*')
                    .eq('id', orderDocId)
                    .single();

                if (!error && orderData) {
                    if (!orderDetails.orderId && orderData.order_id) {
                        setOrderDetails(prev => ({ ...prev, orderId: orderData.order_id }));
                    }
                    const getDisplayStatus = (status: string, seen: boolean) => {
                        switch (status) {
                            case 'Accept Order': return seen === false ? 'Awaiting Confirmation' : 'Preparing';
                            case 'On its way': return 'Out for Delivery';
                            case 'Delivered': return 'Delivered';
                            case 'Declined': return 'Declined';
                            default: return 'Order Placed';
                        }
                    };
                    setStatus(getDisplayStatus(orderData.status, orderData.seen));
                }
            };
            fetchOrderStatus();
            const ordersChannel = supabase
                .channel('confirmation-status')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `id=eq.${orderDocId}` }, () => fetchOrderStatus())
                .subscribe();
            return () => { supabase.removeChannel(ordersChannel); };
        };
        if (orderDetails.guestDocId || (user && orderDetails.orderId)) {
            setupListener();
        }
    }, [orderDetails, user]);

    const copyOrderId = async () => {
        if (orderDetails?.orderId) {
            await navigator.clipboard.writeText(orderDetails.orderId);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleWhatsApp = () => {
        if (!orderDetails) return;
        const { orderId, cart, toPay, selectedAddress } = orderDetails;
        const itemsSummary = cart.map(item => `${item.quantity}x ${item.name}`).join(', ');
        const message = `Hi, I'd like an update on my order #${orderId || 'Processing...'}\n\nItems: ${itemsSummary}\nTotal: ₹${Math.round(toPay)}\nName: ${selectedAddress.name}`;
        window.open(`https://wa.me/${restaurantPhone}?text=${encodeURIComponent(message)}`, '_blank');
    };

    if (!orderDetails) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-white">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            </div>
        );
    }

    const { cart, toPay, selectedAddress, orderId, discount, error } = orderDetails;

    if (error) {
        return (
            <div className="flex flex-col min-h-screen bg-white">
                <main className="flex-grow p-6 flex justify-center items-center">
                    <div className="text-center max-w-sm">
                        <div className="w-16 h-16 mx-auto bg-red-50 rounded-full flex items-center justify-center mb-4">
                            <XCircle className="h-8 w-8 text-red-500" />
                        </div>
                        <h1 className="text-xl font-semibold text-gray-900 mb-2">Order Failed</h1>
                        <p className="text-gray-500 text-sm mb-6">{error}</p>
                        <Link href="/delivery" className="inline-block bg-gray-900 text-white font-medium py-3 px-6 rounded-full text-sm">
                            Back to Menu
                        </Link>
                    </div>
                </main>
            </div>
        );
    }

    const statusConfig = {
        'Awaiting Confirmation': { color: 'bg-amber-500', icon: Clock },
        'Preparing': { color: 'bg-blue-500', icon: ChefHat },
        'Out for Delivery': { color: 'bg-indigo-500', icon: Bike },
        'Delivered': { color: 'bg-green-500', icon: CheckCircle },
        'Declined': { color: 'bg-red-500', icon: XCircle },
        'Order Placed': { color: 'bg-gray-500', icon: Package },
    };

    const currentStatus = statusConfig[status] || statusConfig['Order Placed'];
    const StatusIcon = currentStatus.icon;

    return (
        <>
            <FeedbackModal isOpen={isFeedbackModalOpen} onClose={() => setIsFeedbackModalOpen(false)} />
            <div className="flex flex-col min-h-screen bg-gray-50">
                {/* Header */}
                <header className="bg-white border-b px-4 py-4">
                    <div className="max-w-md mx-auto flex items-center">
                        <Link href="/delivery" className="p-2 -ml-2 hover:bg-gray-100 rounded-full">
                            <ArrowLeft className="h-5 w-5" />
                        </Link>
                        <h1 className="flex-1 text-center font-semibold">Order Confirmed</h1>
                        <div className="w-9" />
                    </div>
                </header>

                <main className="flex-grow p-4">
                    <div className="max-w-md mx-auto space-y-4">

                        {/* Success Message */}
                        <div className="text-center py-8">
                            <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center mb-4">
                                <CheckCircle className="h-8 w-8 text-green-600" />
                            </div>
                            <h2 className="text-xl font-semibold text-gray-900 mb-1">Thank you!</h2>
                            <p className="text-gray-500 text-sm">Your order has been placed successfully</p>

                            {/* Notification Status */}
                            {notificationPermission === 'granted' && (
                                <div className="inline-flex items-center gap-1.5 mt-3 bg-blue-50 text-blue-700 text-xs px-3 py-1.5 rounded-full">
                                    <Bell className="h-3.5 w-3.5" />
                                    <span>We'll notify you when your order updates</span>
                                </div>
                            )}

                            <p className="text-gray-400 text-xs mt-3">
                                Redirecting to home in <span className="font-semibold text-senoa-green">{countdown}</span> seconds...
                            </p>
                        </div>

                        {/* Order ID */}
                        <div className="bg-white rounded-2xl p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-gray-500 uppercase tracking-wide">Order ID</p>
                                    <p className="text-lg font-mono font-semibold text-gray-900 mt-0.5">
                                        {orderId ? `#${orderId}` : <Loader2 className="h-4 w-4 animate-spin inline" />}
                                    </p>
                                </div>
                                <button onClick={copyOrderId} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                                    {copied ? <CheckCircle className="h-5 w-5 text-green-500" /> : <Copy className="h-5 w-5 text-gray-400" />}
                                </button>
                            </div>
                        </div>

                        {/* Status */}
                        <div className="bg-white rounded-2xl p-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className={`${currentStatus.color} w-10 h-10 rounded-full flex items-center justify-center`}>
                                        <StatusIcon className="h-5 w-5 text-white" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase tracking-wide">Status</p>
                                        <p className="font-semibold text-gray-900">{status}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => window.location.reload()}
                                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                                    title="Refresh status"
                                >
                                    <RefreshCw className="h-5 w-5 text-gray-400" />
                                </button>
                            </div>
                        </div>

                        {/* Order Items */}
                        <div className="bg-white rounded-2xl p-4">
                            <p className="text-xs text-gray-500 uppercase tracking-wide mb-3">Items ({cart.length})</p>
                            <div className="space-y-3">
                                {cart.map(item => (
                                    <div key={item.name} className="flex justify-between items-center">
                                        <div className="flex items-center gap-2">
                                            <span className="text-gray-400 text-sm">{item.quantity}×</span>
                                            <span className="text-gray-900 text-sm">{item.name}</span>
                                        </div>
                                        <span className="text-sm font-medium text-gray-900">₹{(item.price * item.quantity).toFixed(0)}</span>
                                    </div>
                                ))}
                            </div>
                            {discount > 0 && (
                                <div className="flex justify-between items-center mt-3 pt-3 border-t text-green-600">
                                    <span className="text-sm">Discount</span>
                                    <span className="text-sm font-medium">-₹{discount.toFixed(0)}</span>
                                </div>
                            )}
                            <div className="flex justify-between items-center mt-3 pt-3 border-t">
                                <span className="font-semibold text-gray-900">Total</span>
                                <span className="font-semibold text-gray-900">₹{Math.round(toPay)}</span>
                            </div>
                        </div>

                        {/* Delivery Address */}
                        <div className="bg-white rounded-2xl p-4">
                            <p className="text-xs text-gray-500 uppercase tracking-wide mb-3">Delivering to</p>
                            <div className="flex items-start gap-3">
                                <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
                                <div>
                                    <p className="text-sm font-medium text-gray-900">{selectedAddress.name}</p>
                                    <p className="text-xs text-gray-500 mt-0.5">{selectedAddress.address}</p>
                                    {selectedAddress.phone && (
                                        <p className="text-xs text-gray-500 mt-1">{selectedAddress.phone}</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3">
                            <a href={`tel:+${restaurantPhone}`} className="flex-1 bg-white border border-gray-200 text-gray-700 font-medium py-3 rounded-full text-sm text-center flex items-center justify-center gap-2">
                                <Phone className="h-4 w-4" />
                                Call
                            </a>
                            <button onClick={handleWhatsApp} className="flex-1 bg-green-500 text-white font-medium py-3 rounded-full text-sm flex items-center justify-center gap-2">
                                <WhatsAppIcon className="h-4 w-4" />
                                WhatsApp
                            </button>
                        </div>

                        {status === 'Delivered' && (
                            <button onClick={() => setIsFeedbackModalOpen(true)} className="w-full bg-amber-50 text-amber-700 font-medium py-3 rounded-full text-sm flex items-center justify-center gap-2 border border-amber-200">
                                <Star className="h-4 w-4" />
                                Rate your experience
                            </button>
                        )}

                        {/* Back to Menu */}
                        <Link href="/delivery" className="block w-full text-center text-gray-500 text-sm py-4">
                            ← Back to Menu
                        </Link>
                    </div>
                </main>
            </div>
        </>
    );
};

export default OrderConfirmationPage;
