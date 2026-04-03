
'use client';



import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useAuthState } from '@/hooks/useAuthState';
import { AuthContext } from '@/contexts/AuthContext';
import { supabase, Timestamp, toTimestamp } from '@/lib/supabase';
import { Loader2, Menu } from 'lucide-react';
import { DashboardSidebar } from '@/components/DashboardSidebar';
import { CreateOrderModal } from '@/components/CreateOrderModal';
import nextDynamic from 'next/dynamic';

import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });

const ConfirmationModal = nextDynamic(() => import('@/components/ConfirmationModal').then(mod => mod.ConfirmationModal));
const FeedbackNotificationPopup = nextDynamic(() => import('@/components/FeedbackNotificationPopup').then(mod => mod.FeedbackNotificationPopup));
const MessageNotificationPopup = nextDynamic(() => import('@/components/MessageNotificationPopup').then(mod => mod.MessageNotificationPopup));
const ReservationNotificationPopup = nextDynamic(() => import('@/components/ReservationNotificationPopup').then(mod => mod.ReservationNotificationPopup));

interface Order {
    id: string;
    order_id: string;
    customer: { name: string; phone: string; };
    type: 'Delivery' | 'Take-away';
    items: string;
    total: number;
    created_at: string;
    seen?: boolean;
    status?: string;
    cart?: any[];
}

const NewOrderModal = ({ order, onAccept, onDecline }) => {
    const [isProcessing, setIsProcessing] = useState(false);

    if (!order) return null;

    const handleAccept = async () => {
        setIsProcessing(true);
        try {
            await onAccept();
        } catch (error) {
            console.error("Failed to accept order:", error);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDecline = async () => {
        setIsProcessing(true);
        try {
            await onDecline();
        } catch (error) {
            console.error("Failed to decline order:", error);
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-sm" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b">
                    <h2 className="text-xl font-bold text-center text-blue-600">New Order Received!</h2>
                </div>
                <div className="p-4 space-y-3">
                    <div className="text-center">
                        <p className="font-bold text-lg">Order #{order.order_id}</p>
                        <p className="text-muted-foreground">{order.type} Order</p>
                    </div>
                    <div>
                        <p className="font-semibold mb-2">{order.customer.name}</p>
                        <div className="bg-gray-50 p-3 rounded-lg max-h-[60vh] overflow-y-auto scrollbar-thin">
                            {order.cart && Array.isArray(order.cart) ? (
                                order.cart.map((item, index) => (
                                    <div key={index} className="flex flex-col border-b border-gray-200 last:border-0 py-2 first:pt-0 last:pb-0">
                                        <div className="flex justify-between items-start">
                                            <span className="text-sm font-medium text-gray-800">
                                                {item.quantity}x {item.name}
                                                {item.selectedVariant && <span className="text-xs text-gray-500 block pl-4">- {item.selectedVariant.name}</span>}
                                            </span>
                                            <span className="text-sm text-gray-600 font-medium">₹{item.price}</span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                order.items.split(',').map((item, i) => (
                                    <div key={i} className="py-2 border-b border-gray-200 last:border-0 text-sm text-gray-800 font-medium">
                                        {item.trim()}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                    <p className="font-bold text-2xl text-center">₹{order.total.toFixed(2)}</p>
                </div>
                <div className="p-4 flex space-x-3">
                    <button onClick={handleDecline} disabled={isProcessing} className="w-1/2 bg-red-500 text-white font-bold py-2 rounded-lg hover:bg-red-600 transition disabled:opacity-50 flex items-center justify-center">
                        {isProcessing ? <Loader2 className="animate-spin h-5 w-5" /> : 'Decline'}
                    </button>
                    <button onClick={handleAccept} disabled={isProcessing} className="w-1/2 bg-senoa-green text-white font-bold py-2 rounded-lg hover:bg-senoa-green-dark transition disabled:opacity-50 flex items-center justify-center">
                        {isProcessing ? <Loader2 className="animate-spin h-5 w-5" /> : 'Accept'}
                    </button>
                </div>
            </div>
        </div>
    );
};


export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const pathname = usePathname();
    const [user, loading] = useAuthState();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [newOrderQueue, setNewOrderQueue] = useState<Order[]>([]);
    const audioRef = useRef<HTMLAudioElement>(null);
    const soundIntervalRef = useRef<NodeJS.Timeout | null>(null);

    // Create Order Modal State
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
    const [confirmationModalProps, setConfirmationModalProps] = useState({ title: '', message: '', onConfirm: () => { }, confirmText: 'OK', cancelText: null });


    useEffect(() => {
        if (!user) return;

        // Initial fetch of unseen orders
        const fetchUnseenOrders = async () => {
            const { data, error } = await supabase
                .from('orders')
                .select('id, order_id, customer, type, items, total, created_at, seen, status, cart')
                .eq('seen', false)
                .neq('status', 'Declined')
                .order('created_at', { ascending: true });

            if (!error && data) {
                setNewOrderQueue(data as Order[]);
            }
        };

        fetchUnseenOrders();

        // Subscribe to real-time changes - use WebSocket payload directly for instant updates
        const channel = supabase
            .channel('orders-unseen-realtime')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'orders'
                },
                (payload) => {
                    const eventType = payload.eventType;
                    const newData = payload.new as Order | null;
                    const oldData = payload.old as { id?: string } | null;

                    if (eventType === 'INSERT' && newData) {
                        // New order inserted - add to queue if unseen and not declined
                        if (newData.seen === false && newData.status !== 'Declined') {
                            setNewOrderQueue(prev => {
                                // Avoid duplicates
                                if (prev.some(o => o.id === newData.id)) return prev;
                                return [...prev, newData];
                            });
                        }
                    } else if (eventType === 'UPDATE' && newData) {
                        // Order updated - check if it should be added, updated, or removed from queue
                        if (newData.seen === true || newData.status === 'Declined') {
                            // Remove from queue (was marked as seen or declined)
                            setNewOrderQueue(prev => prev.filter(o => o.id !== newData.id));
                        } else {
                            // Update existing or add new
                            setNewOrderQueue(prev => {
                                const exists = prev.some(o => o.id === newData.id);
                                if (exists) {
                                    return prev.map(o => o.id === newData.id ? newData : o);
                                } else if (newData.seen === false) {
                                    return [...prev, newData];
                                }
                                return prev;
                            });
                        }
                    } else if (eventType === 'DELETE' && oldData?.id) {
                        // Order deleted - remove from queue
                        setNewOrderQueue(prev => prev.filter(o => o.id !== oldData.id));
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user]);

    useEffect(() => {
        const playSound = () => {
            audioRef.current?.play().catch(e => console.error("Audio play failed:", e));
        };

        if (newOrderQueue.length > 0) {
            // If an interval is already running, clear it to restart it
            if (soundIntervalRef.current) {
                clearInterval(soundIntervalRef.current);
            }
            playSound(); // Play immediately
            soundIntervalRef.current = setInterval(playSound, 2000);
        } else if (newOrderQueue.length === 0 && soundIntervalRef.current) {
            clearInterval(soundIntervalRef.current);
            soundIntervalRef.current = null;
        }

        return () => {
            if (soundIntervalRef.current) {
                clearInterval(soundIntervalRef.current);
            }
        };
    }, [newOrderQueue]);


    const handleAcceptOrder = async () => {
        if (newOrderQueue.length > 0) {
            const orderToAccept = newOrderQueue[0];
            // Immediately remove from queue to close popup
            setNewOrderQueue(prev => prev.filter(o => o.id !== orderToAccept.id));

            const { error } = await supabase
                .from('orders')
                .update({ status: 'Accept Order', seen: true, show_notification: 'preparing' })
                .eq('id', orderToAccept.id);

            if (error) console.error('Error accepting order:', error);
        }
    };

    const handleDeclineOrder = async () => {
        if (newOrderQueue.length > 0) {
            const orderToDecline = newOrderQueue[0];
            // Immediately remove from queue to close popup
            setNewOrderQueue(prev => prev.filter(o => o.id !== orderToDecline.id));

            const { error } = await supabase
                .from('orders')
                .update({ status: 'Declined', seen: true, show_notification: 'declined' })
                .eq('id', orderToDecline.id);

            if (error) console.error('Error declining order:', error);
        }
    };

    const handleAddOrder = async (newOrder: any) => {
        try {
            const { error } = await supabase
                .from('orders')
                .insert([newOrder]);

            if (error) throw error;
        } catch (error) {
            console.error("Error adding order:", error);
            setConfirmationModalProps({
                title: 'Error',
                message: 'Failed to create order. Please check console for details.',
                onConfirm: () => setIsConfirmationModalOpen(false),
                confirmText: 'OK',
                cancelText: null
            });
            setIsConfirmationModalOpen(true);
        }
    };

    const signOut = async () => {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    };

    return (
        <AuthContext.Provider value={{ user, session: null, loading, signOut }}>
            <div className={`flex bg-gray-50 min-h-screen ${inter.className}`}>

                <audio ref={audioRef} src="/notification.mp3" preload="auto"></audio>

                {/* Mobile Header */}
                <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-gray-900 z-30 flex items-center px-4 justify-between shadow-lg">
                    <div className="flex items-center gap-3">
                        <button onClick={() => setIsSidebarOpen(true)} className="p-1.5 -ml-1 text-white hover:bg-white/10 rounded-lg transition-colors">
                            <Menu className="h-6 w-6" />
                        </button>
                        <span className="font-bold text-lg text-white">View N Vibe</span>
                    </div>
                </div>

                {/* Sidebar - Hide on Login Page */}
                {user && !pathname?.includes('/login') && ['team.celvix@gmail.com', 'viewnvibecafe@gmail.com'].includes(user.email || '') && (
                    <DashboardSidebar
                        onCreateOrder={() => setIsCreateModalOpen(true)}
                        isOpen={isSidebarOpen}
                        onClose={() => setIsSidebarOpen(false)}
                    />
                )}

                {/* Main Content Area */}
                <main className={`flex-1 transition-all duration-300 ${user && !pathname?.includes('/login') && ['team.celvix@gmail.com', 'viewnvibecafe@gmail.com'].includes(user.email || '') ? 'md:ml-56' : ''} pt-14 md:pt-0 min-h-screen`}>
                    <NewOrderModal
                        order={newOrderQueue[0]}
                        onAccept={handleAcceptOrder}
                        onDecline={handleDeclineOrder}
                    />
                    <FeedbackNotificationPopup />
                    <MessageNotificationPopup />
                    <ReservationNotificationPopup />
                    <CreateOrderModal
                        isOpen={isCreateModalOpen}
                        onClose={() => setIsCreateModalOpen(false)}
                        onAddOrder={handleAddOrder}
                    />
                    <ConfirmationModal
                        isOpen={isConfirmationModalOpen}
                        onClose={() => setIsConfirmationModalOpen(false)}
                        {...confirmationModalProps}
                    />

                    {loading ? (
                        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
                            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                        </div>
                    ) : children}
                </main>
            </div>
        </AuthContext.Provider>
    );
}
