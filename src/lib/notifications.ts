'use client';

// Browser Notification utility for order updates

export const requestNotificationPermission = async (): Promise<boolean> => {
    if (!('Notification' in window)) {
        console.log('[Notifications] Browser does not support notifications');
        return false;
    }

    if (Notification.permission === 'granted') {
        return true;
    }

    if (Notification.permission !== 'denied') {
        const permission = await Notification.requestPermission();
        return permission === 'granted';
    }

    return false;
};

export const isNotificationSupported = (): boolean => {
    return 'Notification' in window;
};

export const isNotificationPermissionGranted = (): boolean => {
    return 'Notification' in window && Notification.permission === 'granted';
};

interface OrderNotificationOptions {
    orderId: string;
    status: string;
    message?: string;
    icon?: string;
}

export const sendOrderNotification = (options: OrderNotificationOptions): void => {
    const { orderId, status, message, icon } = options;

    if (!isNotificationPermissionGranted()) {
        console.log('[Notifications] Permission not granted');
        return;
    }

    // Define notification content based on status
    const notificationContent: Record<string, { title: string; body: string; tag: string }> = {
        'Accept Order': {
            title: '✅ Order Accepted!',
            body: message || 'Great news! Your order has been accepted and is being prepared.',
            tag: `order-${orderId}-accepted`
        },
        'Preparing': {
            title: '👨‍🍳 Order Being Prepared',
            body: message || 'Your delicious food is being prepared by our chef!',
            tag: `order-${orderId}-preparing`
        },
        'Ready for Pickup': {
            title: '🎉 Order Ready!',
            body: message || 'Your order is ready for pickup. Please collect it!',
            tag: `order-${orderId}-ready`
        },
        'On its way': {
            title: '🛵 Order On The Way!',
            body: message || 'Your order is out for delivery. It will arrive soon!',
            tag: `order-${orderId}-onway`
        },
        'Delivered': {
            title: '📦 Order Delivered!',
            body: message || 'Your order has been delivered. Enjoy your meal!',
            tag: `order-${orderId}-delivered`
        },
        'Cancelled': {
            title: '❌ Order Cancelled',
            body: message || 'Your order has been cancelled. Please contact us for assistance.',
            tag: `order-${orderId}-cancelled`
        }
    };

    const content = notificationContent[status] || {
        title: '📋 Order Update',
        body: message || `Your order status: ${status}`,
        tag: `order-${orderId}-update`
    };

    try {
        const notification = new Notification(content.title, {
            body: content.body,
            icon: icon || '/icons/icon-192x192.png',
            badge: '/icons/icon-72x72.png',
            tag: content.tag,
            requireInteraction: status === 'Ready for Pickup' || status === 'On its way',
            data: { orderId, status }
        });

        // Auto close after 10 seconds (except for important statuses)
        if (status !== 'Ready for Pickup' && status !== 'On its way') {
            setTimeout(() => notification.close(), 10000);
        }

        notification.onclick = () => {
            window.focus();
            notification.close();
        };
    } catch (error) {
        console.error('[Notifications] Error sending notification:', error);
    }
};

// Play a notification sound
export const playNotificationSound = (): void => {
    try {
        const audio = new Audio('/sounds/notification.mp3');
        audio.volume = 0.5;
        audio.play().catch(e => console.log('[Notifications] Could not play sound:', e));
    } catch (error) {
        console.log('[Notifications] Sound not available');
    }
};
