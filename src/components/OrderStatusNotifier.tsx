
'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { ChefHat, Bike, CheckCircle, XCircle, Phone, X, MessageSquare, Star } from 'lucide-react';
import dynamic from 'next/dynamic';
import { sendOrderNotification, isNotificationPermissionGranted, playNotificationSound } from '@/lib/notifications';
import { useSettings } from '@/contexts/SettingsContext';

const FeedbackModal = dynamic(() => import('./FeedbackModal').then(mod => mod.FeedbackModal));

interface SupabaseUser {
  id: string;
  email?: string;
}

export function OrderStatusNotifier() {
  const [notification, setNotification] = useState<{ message: string, icon: React.ReactNode, type: 'success' | 'error' | 'info', status: string, orderId?: string } | null>(null);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [guestOrderId, setGuestOrderId] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [hasCartItems, setHasCartItems] = useState(false);
  const { settings } = useSettings();

  // Get phone from settings or use fallback
  const restaurantPhone = settings?.phone?.replace(/[^+\d]/g, '') || '+917560090700';

  // Persist dismissed orders to sessionStorage so they survive remounts
  const [dismissedOrderIds, setDismissedOrderIds] = useState<Set<string>>(() => {
    if (typeof window === 'undefined') return new Set();
    try {
      const stored = sessionStorage.getItem('dismissedOrderNotifications');
      if (stored) {
        return new Set(JSON.parse(stored));
      }
    } catch (e) { }
    return new Set();
  });

  const pathname = usePathname();

  // Persist dismissed IDs to sessionStorage whenever they change
  useEffect(() => {
    if (dismissedOrderIds.size > 0) {
      try {
        sessionStorage.setItem('dismissedOrderNotifications', JSON.stringify([...dismissedOrderIds]));
      } catch (e) { }
    }
  }, [dismissedOrderIds]);

  useEffect(() => {
    // Get initial session
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
    };
    getSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
        setUser(session?.user ?? null);
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
      }
    });

    const storedGuestId = typeof window !== 'undefined' ? localStorage.getItem('guestOrderId') : null;
    setGuestOrderId(storedGuestId);

    const storedCart = typeof window !== 'undefined' ? localStorage.getItem('cart') : '[]';
    setHasCartItems(JSON.parse(storedCart || '[]').length > 0);

    const handleStorageChange = () => {
      const updatedCart = localStorage.getItem('cart');
      setHasCartItems(JSON.parse(updatedCart || '[]').length > 0);
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('storage', handleStorageChange);
    }
  }, []);

  useEffect(() => {
    // Hide notifier on specific paths
    if (pathname.startsWith('/dashboard') || pathname.includes('/confirmation')) {
      setIsVisible(false);
      return;
    }

    let channel: any = null;

    // Helper to handle order status updates - can be called from HTTP fetch or WebSocket payload
    const handleOrderUpdate = (orderData: any) => {
      let message = '';
      let icon: React.ReactNode = null;
      let type: 'success' | 'error' | 'info' = 'info';
      let status = orderData.show_notification;
      const orderId = orderData.id;

      // Do not show for already dismissed orders, or already dismissed status, or initial state
      if (dismissedOrderIds.has(orderId) || status === 'none' || (user && status === 'new')) return;

      switch (status) {
        case 'preparing':
          message = 'Order Accepted! Your food is being prepared.';
          icon = <ChefHat className="h-5 w-5 mr-2" />;
          type = 'info';
          break;
        case 'on a way':
          message = 'Your rider is on the way!';
          icon = <Bike className="h-5 w-5 mr-2" />;
          type = 'info';
          break;
        case 'delivered':
          message = 'Your order has been delivered. Enjoy!';
          icon = <CheckCircle className="h-6 w-6 mr-3" />;
          type = 'success';
          break;
        case 'declined':
          message = 'Your order has been declined.';
          icon = <XCircle className="h-5 w-5 mr-2" />;
          type = 'error';
          break;
        default:
          return;
      }

      if (message) {
        setNotification({ message, icon, type, status, orderId });
        setIsVisible(true);

        // Send browser notification if permission granted
        if (isNotificationPermissionGranted()) {
          const statusMap: Record<string, string> = {
            'preparing': 'Preparing',
            'on a way': 'On its way',
            'delivered': 'Delivered',
            'declined': 'Cancelled'
          };
          sendOrderNotification({
            orderId: orderData.id,
            status: statusMap[status] || status,
            message
          });
          playNotificationSound();
        }

        if (status === 'declined') {
          setTimeout(async () => {
            setDismissedOrderIds(prev => new Set(prev).add(orderId));
            await supabase.from('orders').update({ show_notification: 'none' }).eq('id', orderData.id);
            setIsVisible(false);
          }, 10000);
        }
      }
    };

    const setupListener = async () => {
      if (!user && !guestOrderId) return;

      // Initial fetch to check current order status - exclude already dismissed notifications
      const fetchOrder = async () => {
        let query = supabase.from('orders').select('*').neq('show_notification', 'none');

        if (user) {
          query = query.eq('customer->>uid', user.id);
        } else if (guestOrderId) {
          query = query.eq('id', guestOrderId);
        }

        const { data: orders, error } = await query.order('created_at', { ascending: false }).limit(1);

        if (!error && orders && orders.length > 0) {
          handleOrderUpdate(orders[0]);
        }
      };

      await fetchOrder();

      // Subscribe to real-time changes - use WebSocket payload directly for instant updates
      // Note: For guest orders we can filter by ID, for logged-in users we receive all updates
      const filter = guestOrderId ? `id=eq.${guestOrderId}` : undefined;

      if (!user && !filter) return;

      channel = supabase
        .channel('order-status-notifier-realtime')
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'orders', filter },
          (payload) => {
            const orderData = payload.new as any;

            // For logged-in users without a filter, check if this order belongs to them
            if (user && orderData.customer?.uid !== user.id) {
              return; // Not our order, ignore
            }

            // Use WebSocket payload directly - no HTTP refetch needed!
            handleOrderUpdate(orderData);
          }
        )
        .subscribe();
    };

    setupListener();

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [user, guestOrderId, pathname]);

  const handleClose = async () => {
    // Add to dismissed set so it won't reappear from WebSocket updates
    if (notification?.orderId) {
      setDismissedOrderIds(prev => new Set(prev).add(notification.orderId!));
    }

    setIsVisible(false);

    // Also update in DB so it doesn't reappear on reload
    let orderIdToUpdate = notification?.orderId || guestOrderId;
    if (!orderIdToUpdate && user) {
      const { data } = await supabase
        .from('orders')
        .select('id')
        .eq('customer->>uid', user.id)
        .neq('show_notification', 'none')
        .limit(1);

      if (data && data.length > 0) {
        orderIdToUpdate = data[0].id;
      }
    }
    if (orderIdToUpdate) {
      await supabase.from('orders').update({ show_notification: 'none' }).eq('id', orderIdToUpdate);
    }
  }

  if (!notification || !isVisible) {
    return null;
  }

  const bgColor = notification.type === 'error' ? 'bg-red-600' : notification.type === 'success' ? 'bg-senoa-green' : 'bg-blue-600';
  const bottomPosition = hasCartItems ? 'bottom-32 md:bottom-6' : 'bottom-6';

  return (
    <>
      <FeedbackModal isOpen={isFeedbackModalOpen} onClose={() => setIsFeedbackModalOpen(false)} />
      <div className={`fixed inset-x-0 mx-auto w-[90%] max-w-sm text-white py-3 px-4 rounded-lg shadow-2xl flex items-center justify-between transition-all duration-300 z-[60] ${bgColor} ${bottomPosition}`}>
        <div className="flex items-center">
          <div className="animate-icon-pulse">{notification.icon}</div>
          <p className="font-semibold text-sm">{notification.message}</p>
        </div>
        <div className="flex items-center space-x-2">
          {notification.status === 'delivered' ? (
            <button
              onClick={() => setIsFeedbackModalOpen(true)}
              className="text-xs font-bold flex items-center bg-white/25 hover:bg-white/40 px-3 py-2 rounded-md space-x-1.5"
            >
              <Star className="h-4 w-4" fill="white" />
              <div className="flex flex-col items-center leading-none">
                <span>Rate</span>
                <span>Us</span>
              </div>
            </button>
          ) : (
            <a href={`tel:${restaurantPhone}`} className="p-1.5 rounded-full hover:bg-white/20">
              <Phone className="h-4 w-4" />
            </a>
          )}
          <button onClick={handleClose} className="p-1.5 rounded-full hover:bg-white/20">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
    </>
  );
}
