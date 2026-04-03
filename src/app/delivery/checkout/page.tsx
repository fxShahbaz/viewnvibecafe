'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, Minus, Tag, ChevronRight, X, MapPin, Loader2, Truck, AlertTriangle, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { supabase, generateReadableOrderId } from '@/lib/supabase';
import { useSettings } from '@/contexts/SettingsContext';
import dynamic from 'next/dynamic';

const CouponModal = dynamic(() => import('@/components/CouponModal').then(mod => mod.CouponModal));
const AddressModal = dynamic(() => import('@/components/AddressModal').then(mod => mod.AddressModal));
const ConfirmationModal = dynamic(() => import('@/components/ConfirmationModal').then(mod => mod.ConfirmationModal));


interface CartItem {
    name: string;
    quantity: number;
    price: number;
    gst_percent?: number;
    imageUrl?: string;
}

interface Coupon {
    code: string;
    description: string;
    discount: (subTotal: number, isFirstOrder?: boolean, isLunch?: boolean, isWeekend?: boolean) => number;
    minOrder?: number;
    freebie?: string;
}

interface Address {
    type: string;
    address: string;
    phone?: string;
    name?: string;
    location?: {
        latitude: number;
        longitude: number;
    }
}

interface SupabaseUser {
    id: string;
    email?: string;
}


export default function CheckoutPage() {
    const router = useRouter();
    const { settings } = useSettings();
    const [cart, setCart] = useState<CartItem[]>([]);
    const [user, setUser] = useState<SupabaseUser | null>(null);
    const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
    const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
    const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
    const [discount, setDiscount] = useState(0);
    const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
    const [isPlacingOrder, setIsPlacingOrder] = useState(false);
    const [isClient, setIsClient] = useState(false);
    const [showDeliveryWarning, setShowDeliveryWarning] = useState(false);

    const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
    const [confirmationModalProps, setConfirmationModalProps] = useState({ title: '', message: '' });

    const MIN_ORDER_FOR_FREE_DELIVERY = 399;

    useEffect(() => {
        setIsClient(true);
        const storedCart = localStorage.getItem('cart');
        if (storedCart) {
            setCart(JSON.parse(storedCart));
        }

        const getSession = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            setUser(session?.user ?? null);
            if (session?.user) {
                // Auto open address modal for logged in users to select their saved address
                setIsAddressModalOpen(true);
            }
        };
        getSession();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            // Only respond to sign in/out events, not token refreshes
            if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
                setUser(session?.user ?? null);
            } else if (event === 'SIGNED_OUT') {
                setUser(null);
            }
        });

        const guestAddress = localStorage.getItem('guestAddress');
        if (guestAddress) {
            setSelectedAddress(JSON.parse(guestAddress));
        }

        return () => subscription.unsubscribe();
    }, []);

    useEffect(() => {
        if (cart.length > 0 && !selectedAddress) {
            setIsAddressModalOpen(true);
        }
    }, [cart, selectedAddress]);

    const itemSubTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const deliveryCharge = itemSubTotal < MIN_ORDER_FOR_FREE_DELIVERY ? 20 : 0;

    const gstTax = cart.reduce((totalTax, item) => {
        const itemTotal = item.price * item.quantity;
        const itemGst = (item.gst_percent || 5) / 100;
        return totalTax + (itemTotal * itemGst);
    }, 0);

    const subTotalForPayment = itemSubTotal - discount + deliveryCharge;
    const toPay = subTotalForPayment + gstTax;

    const updateCartAndLocalStorage = (updatedCart: CartItem[]) => {
        const filteredCart = updatedCart.filter(item => item.quantity > 0);
        setCart(filteredCart);
        localStorage.setItem('cart', JSON.stringify(filteredCart));
        if (filteredCart.length === 0) {
            router.push('/delivery');
        }
    };

    const handleQuantityChange = (name: string, newQuantity: number) => {
        const updatedCart = cart.map(item =>
            item.name === name ? { ...item, quantity: newQuantity } : item
        );
        updateCartAndLocalStorage(updatedCart);
    };

    const handleApplyCoupon = (coupon: Coupon) => {
        const subTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const isFirstOrder = true;
        const now = new Date();
        const isLunch = now.getHours() >= 12 && now.getHours() < 15;
        const isWeekend = now.getDay() === 0 || now.getDay() === 6;

        const calculatedDiscount = coupon.discount(subTotal, isFirstOrder, isLunch, isWeekend);

        if (calculatedDiscount > 0 || coupon.freebie) {
            setAppliedCoupon(coupon);
            setDiscount(calculatedDiscount);
        } else {
            setAppliedCoupon(null);
            setDiscount(0);
        }
        setIsCouponModalOpen(false);
    };

    const handleRemoveCoupon = () => {
        setAppliedCoupon(null);
        setDiscount(0);
    }

    const showAlert = (title: string, message: string) => {
        setConfirmationModalProps({ title, message });
        setIsConfirmationModalOpen(true);
    };

    const handleProceed = async () => {
        if (!selectedAddress || !selectedAddress.name || !selectedAddress.address || !selectedAddress.phone) {
            setIsAddressModalOpen(true);
            return;
        }
        if (!/^\d{10}$/.test(selectedAddress.phone.replace(/^91/, ''))) {
            showAlert('Invalid Phone Number', 'Please provide a valid 10-digit phone number in the selected address.');
            setIsAddressModalOpen(true);
            return;
        }

        // Check if delivery is disabled in settings
        if (settings && settings.delivery_enabled === false) {
            setShowDeliveryWarning(true);
            return;
        }

        setIsPlacingOrder(true);

        try {
            const readableId = await generateReadableOrderId();

            const customerData = {
                name: selectedAddress.name || 'New Customer',
                phone: `91${selectedAddress.phone.replace(/^91/, '')}`,
                uid: user ? user.id : null,
                email: user ? user.email : null,
            };

            const newOrder = {
                order_id: readableId,
                customer: customerData,
                address: selectedAddress.address,
                location: selectedAddress.location || null,
                type: 'Delivery',
                items: cart.map(item => `${item.quantity}x ${item.name}`).join(', '),
                total: toPay,
                status: 'Accept Order',
                cart: cart,
                show_notification: 'new',
                seen: false,
                applied_coupon: appliedCoupon ? { code: appliedCoupon.code, discount: discount } : null,
            };

            // Store order details immediately for confirmation page
            const finalOrderDetails = {
                cart,
                itemSubTotal,
                deliveryCharge,
                gstTax,
                discount,
                toPay,
                selectedAddress,
                appliedCoupon,
                orderId: readableId,
                customerUid: user ? user.id : null,
                guestDocId: null, // Will be updated by confirmation page if needed
            };

            localStorage.setItem('orderDetails', JSON.stringify(finalOrderDetails));
            localStorage.removeItem('cart');
            localStorage.removeItem('guestAddress');

            // For guest users, don't use .select() as RLS blocks SELECT for non-authenticated users
            // This could cause the entire operation to fail even though INSERT is allowed
            if (user) {
                // Logged-in user: can use .select() as they have permission to view their own orders
                const { data, error } = await supabase
                    .from('orders')
                    .insert([newOrder])
                    .select()
                    .single();

                if (error) {
                    throw error;
                }

                // Update order details with the database ID for tracking
                if (data) {
                    const storedDetails = localStorage.getItem('orderDetails');
                    if (storedDetails) {
                        const parsed = JSON.parse(storedDetails);
                        parsed.guestDocId = data.id;
                        localStorage.setItem('orderDetails', JSON.stringify(parsed));
                    }
                }
            } else {
                // Guest user: just insert without trying to select (RLS blocks SELECT for guests)
                const { error } = await supabase
                    .from('orders')
                    .insert([newOrder]);

                if (error) {
                    console.error('Guest order insert error:', error);
                    throw error;
                }

                // For guests, we can't get the order ID back, but the order is saved
                console.log('Guest order placed successfully');
            }

            // Redirect after successful insertion
            router.push('/delivery/confirmation');

        } catch (error) {
            console.error("Error placing order: ", error);
            showAlert("Order Failed", "Could not place your order. Please try again or contact support.");
            setIsPlacingOrder(false);
        }
    };

    const handleAddressSelect = (address: Address) => {
        setSelectedAddress(address);
        if (!user) {
            localStorage.setItem('guestAddress', JSON.stringify(address));
        }
        setIsAddressModalOpen(false);
    }

    const getWhatsAppUrl = () => {
        const phone = settings?.whatsapp?.replace(/[^0-9]/g, '') || '';
        const orderItems = cart.map(item => `  ${item.quantity}x ${item.name} - ₹${item.price * item.quantity}`).join('\n');
        const lines = [
            'Hi, I would like confirmation regarding my delivery order.',
            '',
            '*Order Details:*',
            orderItems,
            '',
            `*Subtotal:* ₹${itemSubTotal}`,
            ...(discount > 0 ? [`*Discount:* -₹${discount}`] : []),
            `*Delivery:* ${deliveryCharge === 0 ? 'Free' : `₹${deliveryCharge}`}`,
            `*GST:* ₹${Math.round(gstTax)}`,
            `*Total:* ₹${Math.round(toPay)}`,
            '',
            '*Delivery Address:*',
            selectedAddress?.name || '',
            selectedAddress?.address || '',
            selectedAddress?.phone ? `Phone: ${selectedAddress.phone}` : '',
            '',
            'Please confirm if you can deliver to my location.',
        ];
        const message = lines.join('\n');
        return `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`;
    };

    if (!isClient || (cart.length === 0 && !isPlacingOrder)) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-white">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            </div>
        );
    }

    return (
        <>
            <ConfirmationModal
                isOpen={isConfirmationModalOpen}
                onClose={() => setIsConfirmationModalOpen(false)}
                title={confirmationModalProps.title}
                message={confirmationModalProps.message}
                onConfirm={() => setIsConfirmationModalOpen(false)}
                confirmText="OK"
                cancelText={null}
            />

            {/* Delivery Disabled Warning Popup */}
            {showDeliveryWarning && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-[100] flex items-center justify-center p-4" onClick={() => setShowDeliveryWarning(false)}>
                    <div
                        className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 fade-in duration-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="p-6 text-center">
                            <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                <AlertTriangle className="h-7 w-7 text-amber-500" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mb-2">Limited Delivery Area</h3>
                            <p className="text-sm text-gray-500 leading-relaxed">
                                We are currently delivering in limited locations in <span className="font-semibold text-gray-700">Dharamshala</span>. Please get confirmation from us on WhatsApp before placing your order.
                            </p>
                        </div>
                        <div className="px-6 pb-6 space-y-3">
                            <a
                                href={getWhatsAppUrl()}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full flex items-center justify-center gap-2.5 bg-[#25D366] text-white font-semibold py-3.5 rounded-xl text-sm hover:bg-[#1fb855] transition-colors active:scale-[0.98]"
                            >
                                <MessageCircle className="h-5 w-5" />
                                Confirm on WhatsApp
                            </a>
                            <button
                                onClick={() => setShowDeliveryWarning(false)}
                                className="w-full py-3 text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors"
                            >
                                Go Back
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="flex flex-col min-h-screen bg-gray-50">
                {/* Header */}
                <header className="bg-white border-b sticky top-0 z-20">
                    <div className="max-w-md mx-auto flex items-center px-4 py-4">
                        <button onClick={() => router.push('/delivery')} className="p-2 -ml-2 hover:bg-gray-100 rounded-full">
                            <ArrowLeft className="h-5 w-5" />
                        </button>
                        <h1 className="flex-1 text-center font-semibold">Checkout</h1>
                        <div className="w-9" />
                    </div>
                </header>

                <main className="flex-grow pb-28">
                    <div className="max-w-md mx-auto p-4 space-y-4">

                        {/* Delivery Address */}
                        <div className="bg-white rounded-2xl p-4">
                            <p className="text-xs text-gray-500 uppercase tracking-wide mb-3">Delivery Address</p>
                            {selectedAddress ? (
                                <div className="flex items-start justify-between">
                                    <div className="flex items-start gap-3">
                                        <MapPin className="h-5 w-5 text-gray-400 mt-0.5" />
                                        <div>
                                            <p className="font-medium text-gray-900">{selectedAddress.name}</p>
                                            <p className="text-sm text-gray-500 mt-0.5">{selectedAddress.address}</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setIsAddressModalOpen(true)}
                                        className="text-sm font-medium text-blue-600"
                                    >
                                        Change
                                    </button>
                                </div>
                            ) : (
                                <button
                                    onClick={() => setIsAddressModalOpen(true)}
                                    className="w-full py-3 border-2 border-dashed border-gray-200 rounded-xl text-gray-500 font-medium text-sm"
                                >
                                    + Add Address
                                </button>
                            )}
                        </div>

                        {/* Order Items */}
                        <div className="bg-white rounded-2xl p-4">
                            <div className="flex items-center justify-between mb-3">
                                <p className="text-xs text-gray-500 uppercase tracking-wide">Your Order</p>
                                <span className="text-xs text-gray-400">{cart.length} item{cart.length > 1 ? 's' : ''}</span>
                            </div>
                            <div className="space-y-4">
                                {cart.map(item => (
                                    <div key={item.name} className="flex items-center justify-between">
                                        <div className="flex-1 min-w-0 pr-4">
                                            <p className="text-sm text-gray-900 truncate">{item.name}</p>
                                            <p className="text-sm text-gray-500">₹{item.price}</p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="flex items-center border border-gray-200 rounded-lg">
                                                <button
                                                    onClick={() => handleQuantityChange(item.name, item.quantity - 1)}
                                                    className="p-2 hover:bg-gray-50"
                                                >
                                                    <Minus size={14} className="text-gray-500" />
                                                </button>
                                                <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                                                <button
                                                    onClick={() => handleQuantityChange(item.name, item.quantity + 1)}
                                                    className="p-2 hover:bg-gray-50"
                                                >
                                                    <Plus size={14} className="text-gray-500" />
                                                </button>
                                            </div>
                                            <span className="text-sm font-medium text-gray-900 w-14 text-right">
                                                ₹{(item.price * item.quantity).toFixed(0)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Coupon */}
                        <div className="bg-white rounded-2xl">
                            {!appliedCoupon ? (
                                <button
                                    onClick={() => setIsCouponModalOpen(true)}
                                    className="flex items-center justify-between w-full p-4"
                                >
                                    <div className="flex items-center gap-3">
                                        <Tag className="h-5 w-5 text-gray-400" />
                                        <span className="text-sm text-gray-700">Apply Coupon</span>
                                    </div>
                                    <ChevronRight className="h-5 w-5 text-gray-300" />
                                </button>
                            ) : (
                                <div className="flex items-center justify-between p-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                                            <Tag className="h-4 w-4 text-green-600" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-900">{appliedCoupon.code}</p>
                                            <p className="text-xs text-green-600">-₹{discount.toFixed(0)} saved</p>
                                        </div>
                                    </div>
                                    <button onClick={handleRemoveCoupon} className="text-sm text-red-500">
                                        Remove
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Bill Summary */}
                        <div className="bg-white rounded-2xl p-4">
                            <p className="text-xs text-gray-500 uppercase tracking-wide mb-3">Bill Summary</p>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Subtotal</span>
                                    <span className="text-gray-900">₹{itemSubTotal.toFixed(0)}</span>
                                </div>
                                {discount > 0 && (
                                    <div className="flex justify-between text-green-600">
                                        <span>Discount</span>
                                        <span>-₹{discount.toFixed(0)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between">
                                    <span className="text-gray-500 flex items-center gap-1">
                                        <Truck className="h-3.5 w-3.5" />
                                        Delivery
                                    </span>
                                    <span className={deliveryCharge === 0 ? 'text-green-600' : 'text-gray-900'}>
                                        {deliveryCharge === 0 ? 'Free' : `₹${deliveryCharge}`}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">GST & Taxes</span>
                                    <span className="text-gray-900">₹{gstTax.toFixed(0)}</span>
                                </div>
                                <div className="flex justify-between pt-3 mt-2 border-t">
                                    <span className="font-semibold text-gray-900">Total</span>
                                    <span className="font-semibold text-gray-900">₹{Math.round(toPay)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </main>

                {/* Footer */}
                <footer className="fixed bottom-0 left-0 right-0 bg-white border-t z-20">
                    <div className="max-w-md mx-auto px-4 py-4">
                        <button
                            onClick={handleProceed}
                            disabled={isPlacingOrder}
                            className="w-full bg-gray-900 text-white font-medium py-4 rounded-full flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            {isPlacingOrder ? (
                                <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                                <>
                                    <span>Place Order</span>
                                    <span className="font-semibold">₹{Math.round(toPay)}</span>
                                </>
                            )}
                        </button>
                    </div>
                </footer>
            </div>

            <CouponModal
                isOpen={isCouponModalOpen}
                onClose={() => setIsCouponModalOpen(false)}
                onApply={handleApplyCoupon}
                subTotal={itemSubTotal}
            />
            <AddressModal
                isOpen={isAddressModalOpen}
                onClose={() => setIsAddressModalOpen(false)}
                onAddressSelect={handleAddressSelect}
            />
        </>
    );
}
