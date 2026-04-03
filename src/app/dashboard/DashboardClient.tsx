'use client';



import { useEffect, useState, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { BarChart, Clock, List, LogOut, Package, RefreshCw, TrendingUp, Users, IndianRupee, Bike, ShoppingBag, X, Phone, Send, Calendar, PlusCircle, Database, User, ClipboardList, Book, DollarSign, Search, Plus, Minus, CalendarPlus, Menu, ClipboardEdit, Info, Tag, Bell, MapPin, Navigation, Edit, Save, Music, Loader2, XCircle, MessageSquare, Eye, EyeOff, LifeBuoy, ShieldAlert, BarChart3, Megaphone, ChefHat, Lock, Mail, ChevronDown, Star } from 'lucide-react';
import Image from 'next/image';
import { useAuth } from '@/contexts/AuthContext';
import { supabase, generateReadableOrderId, Timestamp, toTimestamp, signOut } from '@/lib/supabase';
import nextDynamic from 'next/dynamic';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import { MainDashboardSkeleton } from '@/components/skeletons/MainDashboardSkeleton';
import { useQuery, useQueryClient } from '@tanstack/react-query';

const ConfirmationModal = nextDynamic(() => import('@/components/ConfirmationModal').then(mod => mod.ConfirmationModal));
const CreateOrderModal = nextDynamic(() => import('@/components/CreateOrderModal').then(mod => mod.CreateOrderModal));


const flattenedMenuItems = []; // This will be populated from Firestore

// Define the Order type
interface Order {
    docId: string;
    id: string;
    customer: { name: string; phone: string; };
    type: 'Delivery' | 'Take-away';
    address: string;
    items: string;
    total: number;
    status: 'Accept Order' | 'On its way' | 'Delivered' | 'Declined';
    timestamp: Timestamp;
    seen: boolean;
    showNotification: 'new' | 'preparing' | 'on a way' | 'delivered' | 'declined' | 'none';
    location?: { latitude: number; longitude: number };
    appliedCoupon?: { code: string; discount: number };
    cart?: { name: string, quantity: number, price: number, gst_percent?: number }[];
}

const OrderStatusButton = ({ status, onClick }) => {
    const statuses = ['Accept Order', 'On its way', 'Delivered'];
    const currentStatusIndex = statuses.indexOf(status);

    const getNextStatus = () => {
        if (status === 'Accept Order') return "On its way";
        if (status === 'On its way') return "Mark Delivered";
        return status;
    };

    const nextStatusLabel = getNextStatus();

    const colors = {
        'Accept Order': 'bg-blue-500',
        'On its way': 'bg-yellow-500',
        'Mark Delivered': 'bg-senoa-green',
        'Delivered': 'bg-senoa-green',
    };

    const handleButtonClick = (e) => {
        e.stopPropagation();
        onClick();
    };

    if (status === 'Delivered') {
        return (
            <div className={`text-white text-[10px] font-bold py-1 px-3 rounded-full w-28 text-center transition-colors ${colors[status]}`}>
                Delivered
            </div>
        )
    }

    return (
        <button onClick={handleButtonClick} className={`text-white text-[10px] font-bold py-1 px-3 rounded-full w-28 text-center transition-colors ${colors[status]}`}>
            {nextStatusLabel}
        </button>
    )
}

const UpdateModal = ({ isOpen, onClose, order }) => {
    if (!isOpen || !order) return null;

    const updateMessages = [
        "Your order is confirmed and will be delivered shortly.",
        "Our rider is on the way to your location.",
        "Your order is ready for pickup.",
        "Thank you for your patience. Your order is slightly delayed but will be with you soon."
    ];

    const handleSend = (message) => {
        const whatsappUrl = `https://wa.me/${order.customer.phone}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
        onClose();
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-sm" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b flex justify-between items-center">
                    <h2 className="text-lg font-bold">Share Update with {order.customer.name}</h2>
                    <button onClick={onClose}><X size={24} /></button>
                </div>
                <div className="p-4 space-y-3">
                    {updateMessages.map((msg, index) => (
                        <div key={index} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg">
                            <p className="text-sm flex-1">{msg}</p>
                            <button onClick={() => handleSend(msg)} className="text-blue-500 hover:text-blue-700 p-1.5 rounded-full hover:bg-blue-100 transition-colors ml-2">
                                <Send className="h-4 w-4" />
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

interface CustomerData {
    name: string;
    phone: string;
    address: string;
}

// CreateOrderModal has been moved to @/components/CreateOrderModal


const OrderDetailsModal = ({ isOpen, onClose, order, onUpdateCart }) => {
    const [removedItems, setRemovedItems] = useState<Set<number>>(new Set());

    // Reset removed items when order changes
    useEffect(() => {
        setRemovedItems(new Set());
    }, [order?.docId]);

    const activeCartItems = useMemo(() => {
        if (!order?.cart) return [];
        return order.cart.filter((_, index) => !removedItems.has(index));
    }, [order?.cart, removedItems]);

    const itemSubTotal = useMemo(() => {
        return activeCartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    }, [activeCartItems]);

    const discount = order?.appliedCoupon?.discount || 0;
    const adjustedDiscount = Math.min(discount, itemSubTotal);

    const MIN_ORDER_FOR_FREE_DELIVERY = 399;
    const deliveryCharge = useMemo(() => {
        if (!order || order.type === 'Take-away') return 0;
        return itemSubTotal < MIN_ORDER_FOR_FREE_DELIVERY ? 20 : 0;
    }, [itemSubTotal, order?.type]);

    const gstTax = useMemo(() => {
        return activeCartItems.reduce((totalTax, item) => {
            const itemTotal = item.price * item.quantity;
            const itemGst = (item.gst_percent || 5) / 100;
            return totalTax + (itemTotal * itemGst);
        }, 0);
    }, [activeCartItems]);

    const toPay = itemSubTotal - adjustedDiscount + deliveryCharge + gstTax;

    // Early return AFTER all hooks
    if (!isOpen || !order) return null;

    const displayId = order.id;
    const orderTimestamp = order.timestamp instanceof Timestamp ? order.timestamp.toDate() : new Date();

    const toggleItemRemoval = (index: number) => {
        setRemovedItems(prev => {
            const newSet = new Set(prev);
            if (newSet.has(index)) {
                newSet.delete(index);
            } else {
                newSet.add(index);
            }
            return newSet;
        });
    };

    const handleSaveChanges = async () => {
        if (removedItems.size === 0) return;

        const updatedCart = order.cart.filter((_, index) => !removedItems.has(index));
        const newTotal = toPay;

        // Update items string
        const newItems = updatedCart.map(item => `${item.quantity}x ${item.name}`).join(', ');

        const { error } = await supabase
            .from('orders')
            .update({
                cart: updatedCart,
                total: newTotal,
                items: newItems
            })
            .eq('id', order.docId);

        if (error) {
            console.error('Error updating order:', error);
        } else {
            if (onUpdateCart) onUpdateCart();
            onClose();
        }
    };

    const hasChanges = removedItems.size > 0;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b flex justify-between items-center">
                    <h2 className="text-lg font-bold">Order #{displayId}</h2>
                    <button onClick={onClose}><X size={24} /></button>
                </div>
                <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
                    <div>
                        <h3 className="text-xs font-semibold text-gray-500 mb-2 tracking-wider uppercase ml-1">Customer Details</h3>
                        <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                            <div className="grid grid-cols-2 gap-3 mb-3">
                                <div className="flex items-center space-x-2">
                                    <div className="bg-white p-1.5 rounded-full shadow-sm shrink-0">
                                        <User className="h-3.5 w-3.5 text-gray-600" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Name</p>
                                        <p className="font-bold text-gray-900 text-xs truncate" title={order.customer.name}>{order.customer.name}</p>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <div className="bg-white p-1.5 rounded-full shadow-sm shrink-0">
                                        <Phone className="h-3.5 w-3.5 text-gray-600" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Phone</p>
                                        <a href={`tel:${order.customer.phone}`} className="font-bold text-gray-900 text-xs hover:text-blue-600 transition-colors truncate block">{order.customer.phone}</a>
                                    </div>
                                </div>
                            </div>
                            {order.type === 'Delivery' && (
                                <div className="flex items-start space-x-2 pt-2 border-t border-gray-200">
                                    <div className="bg-white p-1.5 rounded-full shadow-sm mt-0.5 shrink-0">
                                        <MapPin className="h-3.5 w-3.5 text-gray-600" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Address</p>
                                        <p className="font-medium text-gray-900 text-xs leading-relaxed">{order.address}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1">
                            <h3 className="text-xs font-semibold text-gray-500 tracking-wider uppercase">Bill Details</h3>
                            {hasChanges && (
                                <span className="text-xs text-orange-600 font-medium">Modified</span>
                            )}
                        </div>
                        <div className="bg-gray-50 p-3 rounded-lg text-sm space-y-2">
                            {order.cart?.map((item, index) => {
                                const isRemoved = removedItems.has(index);
                                return (
                                    <div key={index} className={`flex justify-between items-center py-1 ${isRemoved ? 'opacity-50' : ''}`}>
                                        <div className="flex items-center gap-2 flex-1">
                                            {!['Delivered', 'Declined'].includes(order.status) && (
                                                <button
                                                    onClick={() => toggleItemRemoval(index)}
                                                    className={`p-1.5 rounded-full transition-all ${isRemoved
                                                        ? 'bg-red-500 hover:bg-red-600 text-white'
                                                        : 'bg-red-50 hover:bg-red-100 text-red-500'
                                                        }`}
                                                    title={isRemoved ? 'Restore item' : 'Remove item'}
                                                >
                                                    {isRemoved ? <Plus size={12} /> : <X size={12} />}
                                                </button>
                                            )}
                                            <span className={isRemoved ? 'line-through text-gray-400' : ''}>
                                                {item.quantity} x {item.name}
                                            </span>
                                        </div>
                                        <span className={isRemoved ? 'line-through text-gray-400' : ''}>
                                            ₹{(item.price * item.quantity).toFixed(2)}
                                        </span>
                                    </div>
                                );
                            })}
                            <div className="border-t my-2"></div>
                            <div className="flex justify-between">
                                <p className="text-muted-foreground">Item Subtotal</p>
                                <p>₹{itemSubTotal.toFixed(2)}</p>
                            </div>
                            {adjustedDiscount > 0 && (
                                <div className="flex justify-between text-senoa-green">
                                    <p>Discount ({order.appliedCoupon.code})</p>
                                    <p>- ₹{adjustedDiscount.toFixed(2)}</p>
                                </div>
                            )}
                            {deliveryCharge > 0 && (
                                <div className="flex justify-between">
                                    <p className="text-muted-foreground">Delivery Charge</p>
                                    <p>₹{deliveryCharge.toFixed(2)}</p>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <p className="text-muted-foreground">GST</p>
                                <p>₹{gstTax.toFixed(2)}</p>
                            </div>
                        </div>
                    </div>
                    <div>
                        <h3 className="text-xs font-semibold text-gray-500 mb-2 tracking-wider uppercase ml-1">Order Info</h3>
                        <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-100 flex items-center justify-between gap-4">
                            <div>
                                <p className="text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1">Type</p>
                                <div className="flex items-center gap-1.5 text-xs font-bold text-gray-800">
                                    {order.type === 'Delivery' ? <Bike size={14} className="text-blue-500" /> : <ShoppingBag size={14} className="text-orange-500" />}
                                    {order.type}
                                </div>
                            </div>
                            <div className="w-px h-8 bg-gray-200"></div>
                            <div>
                                <p className="text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1">Status</p>
                                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${order.status === 'Delivered' ? 'bg-green-100 text-green-700' :
                                    order.status === 'Declined' ? 'bg-red-100 text-red-700' :
                                        order.status === 'On its way' ? 'bg-blue-100 text-blue-700' :
                                            order.status === 'Accept Order' ? 'bg-emerald-100 text-emerald-700' :
                                                'bg-gray-100 text-gray-700'
                                    }`}>
                                    {order.status}
                                </span>
                            </div>
                            <div className="w-px h-8 bg-gray-200"></div>
                            <div>
                                <p className="text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1">Pass Time</p>
                                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-600 whitespace-nowrap">
                                    <Clock size={14} className="text-gray-400" />
                                    <span>{orderTimestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    <span className="text-[10px] text-gray-400 border-l pl-1.5 ml-0.5">{orderTimestamp.toLocaleDateString([], { day: 'numeric', month: 'short' })}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="bg-gray-100 p-4 rounded-b-lg border-t">
                    <div className="flex justify-between items-center mb-3">
                        <span className="font-bold text-base">Grand Total</span>
                        <span className="font-bold text-base">₹{toPay.toFixed(2)}</span>
                    </div>
                    {hasChanges && (
                        <button
                            onClick={handleSaveChanges}
                            className="w-full bg-senoa-green text-white font-bold py-2.5 rounded-lg hover:bg-senoa-green/90 transition flex items-center justify-center gap-2"
                        >
                            <Save size={18} />
                            Save Changes
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

const OrderCard = ({ order, onStatusChange, onCancel, onShareUpdate, onCardClick }) => {
    const handleGetDirections = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (order.location) {
            const { latitude, longitude } = order.location;
            const url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
            window.open(url, '_blank');
        } else if (order.address && order.address !== 'N/A' && order.address !== 'Take-away') {
            const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`;
            window.open(url, '_blank');
        }
    };

    const stopPropagation = (e: React.MouseEvent) => {
        e.stopPropagation();
    };

    const orderTimestamp = order.timestamp instanceof Timestamp ? order.timestamp.toDate() : new Date();

    const displayId = order.id || order.docId.slice(0, 6);
    const isFulfilled = order.status === 'Delivered' || order.status === 'Declined';


    return (
        <div className={`bg-white rounded-2xl p-5 shadow-sm border border-gray-100 h-full flex flex-col relative cursor-pointer hover:border-senoa-accent transition-colors ${order.status === 'Declined' ? 'bg-red-50' : ''}`} onClick={() => onCardClick(order)}>
            <div className="absolute top-4 right-4 flex items-center space-x-2">
                {!isFulfilled && (
                    <>
                        <div className="relative group">
                            <select
                                value={order.status}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => onStatusChange(order.docId, e.target.value)}
                                className={`appearance-none cursor-pointer text-[10px] font-bold pl-3 pr-7 py-1.5 rounded-full border outline-none transition-all ${order.status === 'On its way' ? 'bg-blue-500 text-white border-blue-500 hover:bg-blue-600' :
                                    order.status === 'Accept Order' ? 'bg-emerald-500 text-white border-emerald-500 hover:bg-emerald-600' :
                                        order.status === 'Delivered' ? 'bg-senoa-green text-white border-senoa-green' :
                                            'bg-red-500 text-white border-red-500 hover:bg-red-600'
                                    }`}
                            >
                                <option value="Accept Order" className="text-gray-900 bg-white">Accept Order</option>
                                <option value="On its way" className="text-gray-900 bg-white">On its way</option>
                                <option value="Delivered" className="text-gray-900 bg-white">Delivered</option>
                                <option value="Declined" className="text-gray-900 bg-white">Declined</option>
                            </select>
                            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 pointer-events-none text-white" />
                        </div>
                        <button onClick={(e) => { stopPropagation(e); onCancel(order.docId); }} className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-100 transition-colors">
                            <X className="h-4 w-4" />
                        </button>
                    </>
                )}
            </div>
            <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                    <p className="font-bold text-sm">Order #{displayId}</p>
                    {isFulfilled && (
                        <div className="flex items-center">
                            <p className="text-xs text-muted-foreground">({order.type})</p>
                        </div>
                    )}
                </div>
                <p className="text-sm font-semibold mb-2">{order.customer.name}</p>
                <p className="text-xs text-gray-800 pr-24 truncate">{order.items}</p>
                <div className="flex items-center justify-between md:space-x-4 mt-3">
                    <div className="flex items-center space-x-2">
                        <p className="font-semibold text-sm">₹{order.total.toFixed(2)}</p>
                        {order.appliedCoupon && (
                            <div className="text-xs font-semibold text-white bg-senoa-green px-2 py-0.5 rounded-full flex items-center space-x-1">
                                <Tag size={12} />
                                <span>{order.appliedCoupon.code}</span>
                            </div>
                        )}
                    </div>
                    {isFulfilled && (
                        order.status === 'Delivered' ? (
                            <OrderStatusButton status={order.status} onClick={() => { }} />
                        ) : (
                            <div className={`text-red-600 text-[10px] font-bold py-1 px-3 rounded-full w-28 text-center bg-red-200 flex items-center justify-center space-x-1`}>
                                <XCircle size={12} />
                                <span>Declined</span>
                            </div>
                        )
                    )}
                </div>
            </div>
            {!isFulfilled && <div className="mt-3 pt-3 border-t">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                        <a href={`tel:${order.customer.phone}`} onClick={stopPropagation} className="flex items-center justify-center text-blue-600 bg-blue-50 p-2 rounded-xl transition-colors hover:bg-blue-100">
                            <Phone className="h-4 w-4" />
                        </a>
                        <button onClick={(e) => { stopPropagation(e); onShareUpdate(order); }} className="flex items-center justify-center text-purple-600 bg-purple-50 p-2 rounded-xl transition-colors hover:bg-purple-100">
                            <MessageSquare className="h-4 w-4" />
                        </button>
                    </div>
                    {order.type === 'Delivery' && (
                        <button onClick={handleGetDirections} className="text-xs font-bold text-gray-700 hover:text-gray-900 transition-colors">
                            Get Directions
                        </button>
                    )}
                </div>

            </div>}
        </div>
    );
};


const AccessDenied = ({ email }: { email?: string }) => {
    const handleRetry = () => {
        console.log('Retry clicked');
        window.location.reload();
    };

    const handleLogout = async () => {
        try {
            await signOut();
        } catch (e) {
            console.error('Logout error:', e);
        }
        window.location.href = '/dashboard/login';
    };

    const handleDebug = async () => {
        console.log('Debug clicked');
        try {
            const { data, error } = await supabase.auth.getSession();
            const info = JSON.stringify({ user: data.session?.user?.email, error }, null, 2);
            alert(info);
        } catch (e) {
            alert('Debug error: ' + (e as Error).message);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8">
            <div className="bg-red-50 p-4 rounded-full mb-6">
                <ShieldAlert className="h-16 w-16 text-red-500" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Access Denied</h1>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
                You do not have permission to view this page.
                {email && <span className="block mt-2 font-mono text-xs bg-gray-100 p-1 rounded">Current User: {email}</span>}
                {!email && <span className="block mt-2 font-mono text-xs bg-gray-100 p-1 rounded">Current User: Not Detected (Null)</span>}
            </p>
            <div className="flex space-x-4">
                <button
                    type="button"
                    onClick={handleRetry}
                    className="flex items-center space-x-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold py-3 px-6 rounded-xl cursor-pointer"
                >
                    <RefreshCw className="h-5 w-5" />
                    <span>Retry</span>
                </button>
                <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center space-x-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold py-3 px-6 rounded-xl cursor-pointer"
                >
                    <LogOut className="h-5 w-5" />
                    <span>Logout</span>
                </button>
            </div>
            <div className="mt-8">
                <button
                    type="button"
                    onClick={handleDebug}
                    className="text-xs text-gray-400 underline cursor-pointer"
                >
                    Debug Session
                </button>
            </div>
        </div>
    );
};


import { useScrollVisibility } from '@/hooks/useScrollVisibility';

export default function DashboardPage() {
    const isFloatingButtonVisible = useScrollVisibility();
    const { user, loading } = useAuth();
    const router = useRouter();

    interface Reservation {
        id?: string;
        docId: string; // Made required since we always fetch it
        name: string;
        phone: string;
        email?: string;
        purpose?: string;
        date: string;
        time: string;
        guests: number;
        status: 'Confirmed' | 'Pending' | 'Cancelled' | 'Completed';
        notes?: string;
        timestamp?: Timestamp;
    }

    const [historyOrders, setHistoryOrders] = useState<Order[]>([]);
    const [selectedRange, setSelectedRange] = useState('This Month');
    // Removed duplicate isLoading if it was there, but adding isLoading here as it is used
    // Note: isLoading is now derived from React Query hooks, not useState
    const audioRef = useRef<HTMLAudioElement | null>(null);

    // Modal & Selection States
    const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);


    const [isEditingPlaylist, setIsEditingPlaylist] = useState(false);
    const [activePlaylistTab, setActivePlaylistTab] = useState('playlist1');
    const defaultPlaylists = {
        playlist1: 'https://open.spotify.com/embed/playlist/11nSleISOWGLboWVWPDuwB',
        playlist2: 'https://open.spotify.com/embed/playlist/2supAoPJgyanj1EDv7VV6E',
        playlist3: 'https://open.spotify.com/embed/playlist/2JfKYcemASlKFkjqFYwJIf',
        playlist4: 'https://open.spotify.com/embed/playlist/3cXBYazaDFu80FJWoQd9mq',
        playlist5: 'https://open.spotify.com/embed/playlist/3YIyuHDD3DtS91ANe1NbHN',
    };
    const [playlists, setPlaylists] = useState(defaultPlaylists);
    const [tempPlaylists, setTempPlaylists] = useState(playlists);
    const [isPlaylistVisible, setIsPlaylistVisible] = useState(false);
    const [isOrderHistoryVisible, setIsOrderHistoryVisible] = useState(false);
    const [isHistoryLoading, setIsHistoryLoading] = useState(false);


    const [error, setError] = useState<string | null>(null);

    const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
    const [confirmationModalProps, setConfirmationModalProps] = useState({
        title: '',
        message: '',
        onConfirm: () => { },
        confirmText: 'Confirm',
        cancelText: 'Cancel'
    });

    const showConfirmationModal = (props) => {
        setConfirmationModalProps(props);
        setIsConfirmationModalOpen(true);
    };


    useEffect(() => {
        const storedPlaylists = localStorage.getItem('spotifyPlaylists');
        if (storedPlaylists) {
            const parsedPlaylists = JSON.parse(storedPlaylists);
            setPlaylists(parsedPlaylists);
            setTempPlaylists(parsedPlaylists);
        }
    }, []);

    const handleEditPlaylist = () => {
        setTempPlaylists(playlists); // Reset temp URLs to current saved ones
        setIsEditingPlaylist(true);
    };

    const handleSavePlaylists = () => {
        const newPlaylists = { ...tempPlaylists };
        // Basic validation to ensure it's a Spotify URL
        Object.keys(newPlaylists).forEach(key => {
            if (newPlaylists[key].includes('open.spotify.com/playlist/')) {
                newPlaylists[key] = newPlaylists[key].replace("open.spotify.com/playlist/", "open.spotify.com/embed/playlist/");
            } else if (newPlaylists[key].includes('open.spotify.com/embed/playlist/')) {
                // It's already in the correct format
            }
            else {
                // If invalid, revert to the original URL for that tab
                newPlaylists[key] = playlists[key];
            }
        });

        setPlaylists(newPlaylists);
        localStorage.setItem('spotifyPlaylists', JSON.stringify(newPlaylists));
        setIsEditingPlaylist(false);
    };

    const handleTempPlaylistChange = (tab, url) => {
        setTempPlaylists(prev => ({ ...prev, [tab]: url }));
    };



    const handleReservationStatusChange = async (docId: string, newStatus: string) => {
        try {
            const { error } = await supabase
                .from('reservations')
                .update({ status: newStatus })
                .eq('id', docId);

            if (error) throw error;
            // Invalidate and refetch reservations
            queryClient.invalidateQueries({ queryKey: ['todayReservations'] });
        } catch (error) {
            console.error("Error updating reservation status:", error);
        }
    };
    // Helper to get date range for DB queries
    const getDateRange = (range: string) => {
        const now = new Date();
        const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

        let start: Date;
        let end: Date = now;

        switch (range) {
            case 'Today':
                start = startOfDay(now);
                break;
            case 'Yesterday':
                start = startOfDay(new Date(now.setDate(now.getDate() - 1)));
                end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
                break;
            case 'This Week':
                start = startOfDay(new Date(now.setDate(now.getDate() - now.getDay())));
                end = new Date(); // Current time
                break;
            case 'Last Week':
                const lastWeekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() - 7);
                const lastWeekEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() - 1);
                start = startOfDay(lastWeekStart);
                end = new Date(lastWeekEnd.getFullYear(), lastWeekEnd.getMonth(), lastWeekEnd.getDate(), 23, 59, 59, 999);
                break;
            case 'This Month':
                start = new Date(now.getFullYear(), now.getMonth(), 1);
                end = new Date();
                break;
            case 'Last Month':
                start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
                break;
            case 'Previous Month':
                start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
                end = new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59, 999);
                break;
            case 'This Year':
                start = new Date(now.getFullYear(), 0, 1);
                end = new Date();
                break;
            default:
                start = new Date(now.getFullYear(), now.getMonth(), 1); // Default to this month
                end = new Date();
        }
        return { start: start.toISOString(), end: end.toISOString() };
    };


    const queryClient = useQueryClient();

    // Helper to get cached data
    const getCachedData = (key: string) => {
        try {
            const cached = sessionStorage.getItem(key);
            return cached ? JSON.parse(cached) : undefined;
        } catch (e) {
            console.error('Cache load error:', e);
            return undefined;
        }
    };

    // React Query: Fetch Active Orders
    const { data: activeOrders = [], isLoading: isActiveOrdersLoading } = useQuery({
        queryKey: ['activeOrders'],
        queryFn: async () => {
            console.log('[Dashboard] Fetching active orders...');
            const { data, error } = await supabase
                .from('orders')
                .select('*')
                .in('status', ['Accept Order', 'On its way'])
                .order('created_at', { ascending: false });

            if (error) {
                console.error("Error fetching active orders:", error);
                throw error;
            }

            const mappedOrders: Order[] = (data || []).map(order => ({
                docId: order.id,
                id: order.order_id,
                customer: order.customer,
                type: order.type,
                address: order.address,
                items: order.items,
                total: order.total,
                status: order.status,
                timestamp: toTimestamp(order.created_at),
                seen: order.seen,
                showNotification: order.show_notification,
                location: order.location,
                appliedCoupon: order.applied_coupon,
                cart: order.cart
            }));

            // Cache the result
            try {
                sessionStorage.setItem('dashboard_active_orders_cache', JSON.stringify(mappedOrders));
            } catch (e) { console.error('Cache save error', e) }

            return mappedOrders;
        },
        enabled: !!user,
        initialData: getCachedData('dashboard_active_orders_cache'),
        staleTime: 30 * 1000, // 30 seconds
    });

    // React Query: Fetch Today's Reservations
    const { data: todayReservations = [], isLoading: isReservationsLoading } = useQuery({
        queryKey: ['todayReservations'],
        queryFn: async () => {
            console.log('[Dashboard] Fetching today reservations...');
            const today = new Date().toISOString().split('T')[0];
            const { data, error } = await supabase
                .from('reservations')
                .select('*')
                .eq('date', today);

            if (error) {
                console.error("Error fetching reservations:", error);
                throw error;
            }

            const mappedReservations: Reservation[] = (data || []).map(res => ({
                ...res,
                docId: res.id
            }));

            // Client-side sort by time
            mappedReservations.sort((a, b) => {
                const timeA = parseInt(a.time.replace(':', ''));
                const timeB = parseInt(b.time.replace(':', ''));
                return timeA - timeB;
            });

            // Cache the result
            try {
                sessionStorage.setItem('dashboard_reservations_cache', JSON.stringify(mappedReservations));
            } catch (e) { console.error('Cache save error', e) }

            return mappedReservations;
        },
        enabled: !!user,
        initialData: getCachedData('dashboard_reservations_cache'),
        staleTime: 30 * 1000,
    });

    // React Query: Fetch Today's Reviews
    const { data: todayReviews = [], isLoading: isReviewsLoading } = useQuery({
        queryKey: ['todayReviews'],
        queryFn: async () => {
            console.log('[Dashboard] Fetching today reviews...');
            const today = new Date().toISOString().split('T')[0];
            const { data, error } = await supabase
                .from('feedback')
                .select('*')
                .gte('created_at', today + 'T00:00:00')
                .lte('created_at', today + 'T23:59:59')
                .in('rating', [1, 2, 3])
                .neq('status', 'resolved')
                .order('created_at', { ascending: false });

            if (error) {
                console.error("Error fetching today's reviews:", error);
                throw error;
            }

            return data || [];
        },
        enabled: !!user,
        staleTime: 60 * 1000, // 1 minute
    });

    // Real-time subscriptions (separate from data fetching)
    useEffect(() => {
        if (!user) return;

        // Subscriptions - use WebSocket payload directly when possible
        const ordersChannel = supabase
            .channel('dashboard-orders-realtime')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'orders' },
                (payload) => {
                    console.log('[Dashboard] Real-time order update:', payload.eventType);
                    // Invalidate queries to refetch
                    queryClient.invalidateQueries({ queryKey: ['activeOrders'] });
                    queryClient.invalidateQueries({ queryKey: ['historyOrders'] });
                }
            )
            .subscribe((status) => {
                if (status === 'CHANNEL_ERROR') {
                    setTimeout(() => ordersChannel.subscribe(), 3000);
                }
            });

        const reservationsChannel = supabase
            .channel('dashboard-reservations-realtime')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'reservations' },
                (payload) => {
                    console.log('[Dashboard] Real-time reservation update:', payload.eventType);
                    // Invalidate queries to refetch
                    queryClient.invalidateQueries({ queryKey: ['todayReservations'] });
                }
            )
            .subscribe((status) => {
                if (status === 'CHANNEL_ERROR') {
                    setTimeout(() => reservationsChannel.subscribe(), 3000);
                }
            });

        return () => {
            supabase.removeChannel(ordersChannel);
            supabase.removeChannel(reservationsChannel);
        };
    }, [user, queryClient]);



    // Separate Effect for HISTORY orders based on DATE RANGE
    useEffect(() => {
        if (!user) return;

        const fetchHistoryOrders = async () => {
            setIsHistoryLoading(true);
            const { start, end } = getDateRange(selectedRange);
            console.log(`Fetching history orders for range: ${selectedRange} (${start} - ${end})`);

            const { data, error } = await supabase
                .from('orders')
                .select('*')
                .in('status', ['Delivered', 'Declined']) // History statuses
                .gte('created_at', start)
                .lte('created_at', end)
                .order('created_at', { ascending: false });

            if (error) {
                console.error("Error fetching history orders:", error);
                setError(error.message);
                setHistoryOrders([]);
                setIsHistoryLoading(false);
                return;
            }

            if (data) {
                console.log("History orders fetched:", data.length);
                const mappedOrders: Order[] = data.map(order => ({
                    docId: order.id,
                    id: order.order_id,
                    customer: order.customer,
                    type: order.type,
                    address: order.address,
                    items: order.items,
                    total: order.total,
                    status: order.status,
                    timestamp: toTimestamp(order.created_at),
                    seen: order.seen,
                    showNotification: order.show_notification,
                    location: order.location,
                    appliedCoupon: order.applied_coupon,
                    cart: order.cart
                }));
                setHistoryOrders(mappedOrders);
            } else {
                setHistoryOrders([]); // access control allow origin error might happen if not authorized but we handle that in render
            }
            setIsHistoryLoading(false);
        };

        fetchHistoryOrders();

    }, [selectedRange, user]); // Refetch when date range changes



    const handleStatusChange = async (orderDocId: string, newStatus: string) => {
        let showNotification: 'new' | 'preparing' | 'on a way' | 'delivered' | 'declined' | 'none';

        switch (newStatus) {
            case 'Accept Order': showNotification = 'preparing'; break;
            case 'On its way': showNotification = 'on a way'; break;
            case 'Delivered': showNotification = 'delivered'; break;
            case 'Declined': showNotification = 'declined'; break;
            default: showNotification = 'none';
        }

        // Sync to database
        const { error } = await supabase
            .from('orders')
            .update({ status: newStatus, show_notification: showNotification })
            .eq('id', orderDocId);

        if (error) {
            console.error('Error updating order status:', error);
        } else {
            // Invalidate queries to refetch fresh data
            queryClient.invalidateQueries({ queryKey: ['activeOrders'] });
            queryClient.invalidateQueries({ queryKey: ['historyOrders'] });
        }
    };

    const handleAddOrder = async (order: any) => {
        try {
            await supabase.from('orders').insert([order]);
            setIsCreateModalOpen(false);
        } catch (error) {
            console.error("Error adding order: ", error);
        }
    };

    const confirmCancelOrder = (orderDocId: string) => {
        showConfirmationModal({
            title: 'Delete Order',
            message: 'Are you sure you want to delete this order? This action is permanent.',
            onConfirm: () => handleCancelOrder(orderDocId),
            confirmText: 'Delete'
        });
    };

    const handleCancelOrder = async (orderDocId) => {
        await supabase.from('orders').delete().eq('id', orderDocId);
        // Invalidate queries to refetch
        queryClient.invalidateQueries({ queryKey: ['activeOrders'] });
        queryClient.invalidateQueries({ queryKey: ['historyOrders'] });
    };

    const handleShareUpdate = (order) => {
        setSelectedOrder(order);
        setIsUpdateModalOpen(true);
    }

    const handleCardClick = (order) => {
        setSelectedOrder(order);
        setIsDetailsModalOpen(true);
    };


    const metrics = useMemo(() => {
        // Sales/Metrics come from HISTORY (Delivered) + ACTIVE (if you want to count active value?)
        // Usually Metrics "Total Sales" implies *Completed* sales.
        // "Active Orders" count is from Active list.

        // Note: historyOrders are ALREADY filtered by the selected Date Range from the DB query.
        // So we just sum them up!

        const fulfilledInHistory = historyOrders.filter(o => o.status === 'Delivered');
        const totalSales = fulfilledInHistory.reduce((sum, o) => sum + o.total, 0);
        const totalOrders = fulfilledInHistory.length;
        const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;
        const activeOrdersCount = activeOrders.length;

        return { totalSales, totalOrders, avgOrderValue, activeOrdersCount };
    }, [historyOrders, activeOrders]);

    const deliveryOrders = activeOrders.filter(o => o.type === 'Delivery');
    const takeAwayOrders = activeOrders.filter(o => o.type === 'Take-away');

    const groupOrdersByDate = (ordersToGroup: Order[]) => {
        const groups: Record<string, Order[]> = {};
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const todayStr = today.toDateString();
        const yesterdayStr = yesterday.toDateString();

        ordersToGroup.forEach(order => {
            if (!order.timestamp) return;
            // Handle timestamp conversion safely
            let orderDate: Date;
            if (typeof (order.timestamp as any).toDate === 'function') {
                orderDate = (order.timestamp as any).toDate();
            } else if (order.timestamp instanceof Date) {
                orderDate = order.timestamp;
            } else {
                orderDate = new Date(order.timestamp as any);
            }

            const orderDateStr = orderDate.toDateString();
            let key;
            if (orderDateStr === todayStr) {
                key = 'Today';
            } else if (orderDateStr === yesterdayStr) {
                key = 'Yesterday';
            } else {
                key = orderDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
            }

            if (!groups[key]) {
                groups[key] = [];
            }
            groups[key].push(order);
        });
        return groups;
    };

    const [activeOrderTab, setActiveOrderTab] = useState<'Delivery' | 'Take-away'>('Delivery');

    // historyOrders is already our list of interest for the history view
    const groupedOrderHistory = groupOrdersByDate(historyOrders);

    const renderContent = () => {
        // Show loading skeleton while auth is loading OR any data is loading
        if (loading || isActiveOrdersLoading || isReservationsLoading || isReviewsLoading) {
            return <MainDashboardSkeleton />;
        }
        // If no user is logged in, redirect to login
        if (!user) {
            router.push('/dashboard/login');
            return null;
        }
        // If user is logged in but not authorized
        if (!['team.celvix@gmail.com', 'viewnvibecafe@gmail.com'].includes(user.email || '')) {
            return <AccessDenied email={user?.email} />;
        }
        return (
            <main className="container mx-auto p-4 sm:p-6 lg:p-8">
                <div className="sm:hidden flex space-x-2 mb-6">
                    <button onClick={() => setIsCreateModalOpen(true)} className="flex-1 flex items-center justify-center space-x-2 text-xs font-semibold px-2 py-3 rounded-lg bg-senoa-green text-white hover:bg-senoa-green-dark transition-colors">
                        <PlusCircle className="h-4 w-4" />
                        <span>Create</span>
                    </button>
                    <button onClick={() => router.push('/dashboard/edit-menu')} className="flex-1 flex items-center justify-center space-x-2 text-xs font-semibold px-2 py-3 rounded-lg border text-gray-700 hover:bg-gray-100 transition-colors">
                        <ClipboardEdit className="h-4 w-4" />
                        <span>Menu</span>
                    </button>
                    <button onClick={() => router.push('/dashboard/database')} className="flex-1 flex items-center justify-center space-x-2 text-xs font-semibold px-2 py-3 rounded-lg border text-gray-700 hover:bg-gray-100 transition-colors">
                        <Database className="h-4 w-4" />
                        <span>Data</span>
                    </button>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-3">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <div className={`space-y-8 ${isPlaylistVisible ? 'lg:col-span-2' : 'lg:col-span-3 w-full max-w-5xl mx-auto'}`}>
                                {/* Analytics Section */}
                                <section>
                                    <div className="flex justify-between items-center mb-4">
                                        <h2 className="text-lg font-semibold flex items-center">
                                            <BarChart className="h-5 w-5 mr-2" /> Key Metrics
                                        </h2>
                                        <select
                                            value={selectedRange}
                                            onChange={(e) => setSelectedRange(e.target.value)}
                                            className="text-sm border rounded-md px-3 py-1 focus:ring-2 focus:ring-green-500 outline-none bg-white"
                                        >
                                            <option>Today</option>
                                            <option>Yesterday</option>
                                            <option>This Week</option>
                                            <option>Last Week</option>
                                            <option>This Month</option>
                                            <option>Last Month</option>
                                            <option>Previous Month</option>
                                            <option>This Year</option>
                                        </select>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                                        {[
                                            { title: 'Total Sales', value: metrics.totalSales, icon: IndianRupee, prefix: '₹', color: 'text-senoa-accent', bgColor: 'bg-senoa-accent/10' },
                                            { title: 'Fulfilled Orders', value: metrics.totalOrders, icon: Package, prefix: '', color: 'text-blue-600', bgColor: 'bg-blue-50' },
                                            { title: 'Avg. Order Value', value: metrics.avgOrderValue, icon: TrendingUp, prefix: '₹', color: 'text-emerald-600', bgColor: 'bg-emerald-50' },
                                            { title: 'Active Orders', value: metrics.activeOrdersCount, icon: Users, prefix: '', color: 'text-purple-600', bgColor: 'bg-purple-50' },
                                        ].map((metric, i) => (
                                            <div key={i} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:border-senoa-accent transition-colors">
                                                <div className="flex items-start justify-between mb-3">
                                                    <div className={`p-2.5 rounded-xl ${metric.bgColor}`}>
                                                        <metric.icon className={`h-5 w-5 ${metric.color}`} />
                                                    </div>
                                                </div>
                                                <div>
                                                    <p className="text-xs font-semibold text-gray-500 mb-0.5 uppercase tracking-wide">{metric.title}</p>
                                                    <h3 className="text-2xl font-bold text-gray-900 tracking-tight">
                                                        {metric.prefix}<AnimatedCounter endValue={metric.value} />
                                                    </h3>
                                                </div>
                                            </div>
                                        ))}
                                    </div>





                                </section>

                                {/* Active Orders Section */}
                                <section>
                                    <div className="flex justify-between items-center mb-4">
                                        <h2 className="text-lg font-semibold flex items-center"><Clock className="h-5 w-5 mr-2" /> Active Orders</h2>
                                        <div className="flex items-center space-x-2 bg-gray-100 p-1 rounded-lg relative">
                                            {/* Animated Sliding Pill */}
                                            <div
                                                className="absolute top-1 bottom-1 bg-white rounded-md shadow-sm transition-all duration-300 ease-out"
                                                style={{
                                                    width: 'calc(50% - 4px)',
                                                    left: activeOrderTab === 'Delivery' ? '4px' : 'calc(50%)',
                                                }}
                                            />
                                            <button
                                                onClick={() => setActiveOrderTab('Delivery')}
                                                className={`relative z-10 flex items-center px-4 py-2 rounded-md text-sm font-semibold transition-colors duration-200 ${activeOrderTab === 'Delivery' ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                                            >
                                                <Bike className="h-4 w-4 mr-2" /> Delivery
                                                {deliveryOrders.length > 0 && (
                                                    <span className={`ml-2 px-2 py-0.5 text-xs font-bold rounded-full transition-colors duration-200 ${activeOrderTab === 'Delivery' ? 'bg-blue-100 text-blue-600' : 'bg-gray-200 text-gray-600'}`}>
                                                        {deliveryOrders.length}
                                                    </span>
                                                )}
                                            </button>
                                            <button
                                                onClick={() => setActiveOrderTab('Take-away')}
                                                className={`relative z-10 flex items-center px-4 py-2 rounded-md text-sm font-semibold transition-colors duration-200 ${activeOrderTab === 'Take-away' ? 'text-purple-600' : 'text-gray-500 hover:text-gray-700'}`}
                                            >
                                                <ShoppingBag className="h-4 w-4 mr-2" /> Take-Away
                                                {takeAwayOrders.length > 0 && (
                                                    <span className={`ml-2 px-2 py-0.5 text-xs font-bold rounded-full transition-colors duration-200 ${activeOrderTab === 'Take-away' ? 'bg-purple-100 text-purple-600' : 'bg-gray-200 text-gray-600'}`}>
                                                        {takeAwayOrders.length}
                                                    </span>
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {activeOrderTab === 'Delivery' ? (
                                            deliveryOrders.length > 0 ? (
                                                deliveryOrders.map(order => <OrderCard key={order.docId} order={order} onStatusChange={handleStatusChange} onCancel={confirmCancelOrder} onShareUpdate={handleShareUpdate} onCardClick={handleCardClick} />)
                                            ) : (
                                                <div className="col-span-full">
                                                    <p className="text-muted-foreground text-center py-8 bg-white rounded-2xl shadow-sm border border-gray-100">No active delivery orders.</p>
                                                </div>
                                            )
                                        ) : (
                                            takeAwayOrders.length > 0 ? (
                                                takeAwayOrders.map(order => <OrderCard key={order.docId} order={order} onStatusChange={handleStatusChange} onCancel={confirmCancelOrder} onShareUpdate={handleShareUpdate} onCardClick={handleCardClick} />)
                                            ) : (
                                                <div className="col-span-full">
                                                    <p className="text-muted-foreground text-center py-8 bg-white rounded-2xl shadow-sm border border-gray-100">No active take-away orders.</p>
                                                </div>
                                            )
                                        )}
                                    </div>
                                </section>


                                {/* Today's Reservations Section */}
                                <section className="mt-8">
                                    <div className="flex justify-between items-center mb-4">
                                        <div className="flex items-center space-x-2">
                                            <h2 className="text-lg font-semibold flex items-center"><Calendar className="h-5 w-5 mr-2" /> Today's Reservations</h2>
                                            <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-0.5 rounded-full">{todayReservations?.filter(r => r.status !== 'Cancelled').length || 0}</span>
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        {todayReservations && todayReservations.filter(r => r.status !== 'Cancelled').length > 0 ? (
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                {todayReservations.filter(r => r.status !== 'Cancelled').map(res => (
                                                    <div key={res.docId} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
                                                        <div>
                                                            <div className="flex justify-between items-start mb-2">
                                                                <div className="flex items-center space-x-2">
                                                                    <div className="bg-emerald-50 text-emerald-600 font-semibold px-2.5 py-1 rounded-lg text-sm">{res.time}</div>
                                                                    <h3 className="font-bold">{res.name}</h3>
                                                                </div>
                                                                <div className="relative group">
                                                                    <select
                                                                        value={res.status}
                                                                        onChange={(e) => handleReservationStatusChange(res.docId, e.target.value)}
                                                                        className={`appearance-none cursor-pointer text-[10px] font-bold pl-2.5 pr-6 py-1 rounded-full border outline-none transition-all ${res.status === 'Confirmed' ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100' :
                                                                            res.status === 'Completed' ? 'bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100' :
                                                                                res.status === 'Cancelled' ? 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100' :
                                                                                    'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100'
                                                                            }`}
                                                                    >
                                                                        <option value="Pending">Pending</option>
                                                                        <option value="Confirmed">Confirmed</option>
                                                                        <option value="Completed">Completed</option>
                                                                        <option value="Cancelled">Cancelled</option>
                                                                    </select>
                                                                    <ChevronDown className={`absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 pointer-events-none ${res.status === 'Confirmed' ? 'text-emerald-500' :
                                                                        res.status === 'Completed' ? 'text-blue-500' :
                                                                            res.status === 'Cancelled' ? 'text-red-500' :
                                                                                'text-amber-500'
                                                                        }`} />
                                                                </div>
                                                            </div>
                                                            <div className="text-sm text-gray-600 space-y-1 mb-3">
                                                                <p className="flex items-center"><Users className="h-4 w-4 mr-2 text-gray-400" /> {res.guests} Guests</p>
                                                                <p className="flex items-center"><Phone className="h-4 w-4 mr-2 text-gray-400" /> {res.phone}</p>
                                                                {res.email && <p className="flex items-center"><Mail className="h-4 w-4 mr-2 text-gray-400" /> {res.email}</p>}
                                                                {res.purpose && <p className="text-xs bg-gray-100 inline-block px-2 py-1 rounded mt-1">{res.purpose}</p>}
                                                                {res.notes && <p className="text-xs italic text-gray-500 mt-1 border-l-2 pl-2">"{res.notes}"</p>}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-muted-foreground text-center py-4 bg-white rounded-2xl shadow-sm border border-gray-100">No reservations for today.</p>
                                        )}
                                    </div>
                                </section>

                                {/* Today's Reviews Section */}
                                <section className="mt-8">
                                    <div className="flex justify-between items-center mb-4">
                                        <div className="flex items-center space-x-2">
                                            <h2 className="text-lg font-semibold flex items-center"><Star className="h-5 w-5 mr-2 text-amber-500" /> Today's Reviews</h2>
                                            <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-0.5 rounded-full">{todayReviews.length}</span>
                                        </div>
                                        <a href="/dashboard/ratings" className="text-sm font-semibold text-blue-600 hover:text-blue-700">View All →</a>
                                    </div>
                                    <div className="space-y-4">
                                        {todayReviews.length > 0 ? (
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                {todayReviews.map(review => (
                                                    <div key={review.id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                                                        <div className="flex justify-between items-start mb-3">
                                                            <div className="flex items-center gap-1">
                                                                {[1, 2, 3, 4, 5].map(star => (
                                                                    <Star
                                                                        key={star}
                                                                        className={`h-4 w-4 ${star <= review.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`}
                                                                    />
                                                                ))}
                                                            </div>
                                                            <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full font-medium">Pending</span>
                                                        </div>
                                                        <p className="text-sm text-gray-700 mb-3 line-clamp-2">"{review.message || 'No message'}"</p>
                                                        <div className="text-xs text-gray-500 space-y-1">
                                                            <p className="flex items-center"><User className="h-3.5 w-3.5 mr-1.5 text-gray-400" />{review.customer_info?.name || 'Anonymous'}</p>
                                                            {review.customer_info?.phone && (
                                                                <p className="flex items-center"><Phone className="h-3.5 w-3.5 mr-1.5 text-gray-400" />{review.customer_info.phone}</p>
                                                            )}
                                                            <p className="flex items-center"><Clock className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                                                                {new Date(review.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                                            </p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-muted-foreground text-center py-4 bg-white rounded-2xl shadow-sm border border-gray-100">No pending reviews for today. 🎉</p>
                                        )}
                                    </div>
                                </section>

                                {/* Order History Section */}
                                <section className="mt-20">
                                    <div className="flex justify-between items-center mb-4">
                                        <h2 className="text-lg font-semibold flex items-center"><List className="h-5 w-5 mr-2" /> Order History</h2>
                                        <button onClick={() => setIsOrderHistoryVisible(!isOrderHistoryVisible)} className="flex items-center text-sm font-semibold text-gray-600 hover:text-gray-900">
                                            {isOrderHistoryVisible ? <EyeOff className="h-4 w-4 mr-1" /> : <Eye className="h-4 w-4 mr-1" />}
                                            {isOrderHistoryVisible ? 'Hide' : 'Show'}
                                        </button>
                                    </div>
                                    {isOrderHistoryVisible && (
                                        <div className="space-y-6">
                                            {Object.entries(groupedOrderHistory).length > 0 ? Object.entries(groupedOrderHistory).map(([date, ordersInGroup]) => {
                                                const dailyTotal = (ordersInGroup as any[]).filter(o => o.status === 'Delivered').reduce((sum, order) => sum + order.total, 0);
                                                return (
                                                    <div key={date}>
                                                        <div className="flex justify-between items-center mb-3">
                                                            <h3 className="text-md font-semibold flex items-center text-muted-foreground">
                                                                <Calendar className="h-4 w-4 mr-2" /> {date}
                                                            </h3>
                                                            <p className="text-md font-semibold text-muted-foreground">
                                                                Total: ₹{dailyTotal.toFixed(2)}
                                                            </p>
                                                        </div>
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                            {(ordersInGroup as Order[]).map(order => <OrderCard key={order.docId} order={order} onStatusChange={handleStatusChange} onCancel={confirmCancelOrder} onShareUpdate={handleShareUpdate} onCardClick={handleCardClick} />)}
                                                        </div>
                                                    </div>
                                                )
                                            }) : (
                                                <p className="text-muted-foreground text-center py-4 bg-white rounded-2xl shadow-sm border border-gray-100">No orders found for the selected period.</p>
                                            )}
                                        </div>
                                    )}
                                </section>
                            </div>

                            {/* Right Column */}
                            {isPlaylistVisible && (
                                <div className="hidden lg:block lg:col-span-1 space-y-8">
                                    <section>
                                        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                                            <div className="flex justify-between items-center mb-4">
                                                <h3 className="font-semibold text-sm">Your Playlists</h3>
                                                <div className="flex items-center space-x-2">
                                                    <button onClick={() => setIsPlaylistVisible(false)} className="text-xs font-semibold flex items-center text-gray-500 hover:text-gray-700">
                                                        <EyeOff className="h-3 w-3 mr-1" />
                                                        Hide
                                                    </button>
                                                    <button onClick={isEditingPlaylist ? handleSavePlaylists : handleEditPlaylist} className="text-xs font-semibold flex items-center text-blue-600">
                                                        {isEditingPlaylist ? <Save className="h-3 w-3 mr-1" /> : <Edit className="h-3 w-3 mr-1" />}
                                                        {isEditingPlaylist ? 'Save' : 'Edit'}
                                                    </button>
                                                </div>
                                            </div>
                                            {isEditingPlaylist ? (
                                                <div className="space-y-3 mb-4">
                                                    <div>
                                                        <label className="text-xs font-semibold text-gray-500">Vibe 1</label>
                                                        <input
                                                            type="text"
                                                            value={tempPlaylists.playlist1}
                                                            onChange={(e) => handleTempPlaylistChange('playlist1', e.target.value)}
                                                            placeholder="Paste Spotify Playlist URL"
                                                            className="w-full border rounded-md px-3 py-1.5 text-xs focus:ring-2 focus:ring-green-500 outline-none"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-xs font-semibold text-gray-500">Vibe 2</label>
                                                        <input
                                                            type="text"
                                                            value={tempPlaylists.playlist2}
                                                            onChange={(e) => handleTempPlaylistChange('playlist2', e.target.value)}
                                                            placeholder="Paste Spotify Playlist URL"
                                                            className="w-full border rounded-md px-3 py-1.5 text-xs focus:ring-2 focus:ring-green-500 outline-none"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-xs font-semibold text-gray-500">Vibe 3</label>
                                                        <input
                                                            type="text"
                                                            value={tempPlaylists.playlist3}
                                                            onChange={(e) => handleTempPlaylistChange('playlist3', e.target.value)}
                                                            placeholder="Paste Spotify Playlist URL"
                                                            className="w-full border rounded-md px-3 py-1.5 text-xs focus:ring-2 focus:ring-green-500 outline-none"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-xs font-semibold text-gray-500">Piano</label>
                                                        <input
                                                            type="text"
                                                            value={tempPlaylists.playlist4}
                                                            onChange={(e) => handleTempPlaylistChange('playlist4', e.target.value)}
                                                            placeholder="Paste Spotify Playlist URL"
                                                            className="w-full border rounded-md px-3 py-1.5 text-xs focus:ring-2 focus:ring-green-500 outline-none"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-xs font-semibold text-gray-500">Instrumental</label>
                                                        <input
                                                            type="text"
                                                            value={tempPlaylists.playlist5}
                                                            onChange={(e) => handleTempPlaylistChange('playlist5', e.target.value)}
                                                            placeholder="Paste Spotify Playlist URL"
                                                            className="w-full border rounded-md px-3 py-1.5 text-xs focus:ring-2 focus:ring-green-500 outline-none"
                                                        />
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex space-x-1 border-b mb-2">
                                                    <button onClick={() => setActivePlaylistTab('playlist1')} className={`px-3 py-1.5 text-xs font-semibold rounded-t-md ${activePlaylistTab === 'playlist1' ? 'bg-gray-100 border-x border-t' : 'text-gray-500'}`}>Vibe 1</button>
                                                    <button onClick={() => setActivePlaylistTab('playlist2')} className={`px-3 py-1.5 text-xs font-semibold rounded-t-md ${activePlaylistTab === 'playlist2' ? 'bg-gray-100 border-x border-t' : 'text-gray-500'}`}>Vibe 2</button>
                                                    <button onClick={() => setActivePlaylistTab('playlist3')} className={`px-3 py-1.5 text-xs font-semibold rounded-t-md ${activePlaylistTab === 'playlist3' ? 'bg-gray-100 border-x border-t' : 'text-gray-500'}`}>Vibe 3</button>
                                                    <button onClick={() => setActivePlaylistTab('playlist4')} className={`px-3 py-1.5 text-xs font-semibold rounded-t-md ${activePlaylistTab === 'playlist4' ? 'bg-gray-100 border-x border-t' : 'text-gray-500'}`}>Piano</button>
                                                    <button onClick={() => setActivePlaylistTab('playlist5')} className={`px-3 py-1.5 text-xs font-semibold rounded-t-md ${activePlaylistTab === 'playlist5' ? 'bg-gray-100 border-x border-t' : 'text-gray-500'}`}>Instrumental</button>
                                                </div>
                                            )}
                                            <iframe
                                                key={playlists[activePlaylistTab]}
                                                style={{ borderRadius: "12px", width: "100%", height: "560px" }}
                                                src={playlists[activePlaylistTab]}
                                                frameBorder="0"
                                                allowFullScreen={false}
                                                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                                                loading="lazy">
                                            </iframe>
                                        </div>
                                    </section>
                                </div>
                            )}
                        </div>
                    </div >
                </div >
            </main >
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <ConfirmationModal
                isOpen={isConfirmationModalOpen}
                onClose={() => setIsConfirmationModalOpen(false)}
                {...confirmationModalProps}
            />

            {renderContent()}

            {!isPlaylistVisible && (
                <button
                    onClick={() => setIsPlaylistVisible(true)}
                    className={`hidden lg:flex items-center space-x-3 fixed bottom-8 right-8 bg-senoa-green text-white px-6 py-3 rounded-full shadow-lg hover:bg-senoa-green-dark transition-all duration-300 transform hover:scale-105 z-30 ${isFloatingButtonVisible ? 'translate-y-0 opacity-100' : 'translate-y-24 opacity-0 pointer-events-none'}`}
                >
                    <Music className="h-5 w-5" />
                    <span className="text-sm font-semibold">Show Music</span>
                </button>
            )}
            <CreateOrderModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onAddOrder={handleAddOrder}
            />
            <UpdateModal
                isOpen={isUpdateModalOpen}
                onClose={() => setIsUpdateModalOpen(false)}
                order={selectedOrder}
            />
            <OrderDetailsModal
                isOpen={isDetailsModalOpen}
                onClose={() => setIsDetailsModalOpen(false)}
                order={selectedOrder}
                onUpdateCart={() => window.location.reload()}
            />
        </div>
    );
}
