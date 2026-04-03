'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, Minus, Tag, ChevronRight, Loader2 } from 'lucide-react';
import dynamic from 'next/dynamic';

const CouponModal = dynamic(() => import('@/components/CouponModal').then(mod => mod.CouponModal));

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

export default function CheckoutPage() {
  const router = useRouter();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [discount, setDiscount] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    const storedCart = localStorage.getItem('cart');
    if (storedCart) {
      setCart(JSON.parse(storedCart));
    } else {
      router.push('/take-away');
    }
  }, [router]);

  const updateCartAndLocalStorage = (updatedCart: CartItem[]) => {
    const filteredCart = updatedCart.filter(item => item.quantity > 0);
    setCart(filteredCart);
    if (typeof window !== 'undefined') {
      localStorage.setItem('cart', JSON.stringify(filteredCart));
      if (filteredCart.length === 0) {
        router.push('/take-away');
      }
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

  const handleProceed = () => {
    setIsProcessing(true);
    if (typeof window !== 'undefined') {
      const orderDetails = {
        cart,
        itemSubTotal,
        gstTax,
        discount,
        toPay,
        appliedCoupon
      };
      localStorage.setItem('orderDetails', JSON.stringify(orderDetails));
      router.push('/take-away/details');
    }
  };

  if (!isClient || !cart.length) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    );
  }

  const itemSubTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const gstTax = cart.reduce((totalTax, item) => {
    const itemTotal = item.price * item.quantity;
    const itemGst = (item.gst_percent || 5) / 100;
    return totalTax + (itemTotal * itemGst);
  }, 0);

  const subTotalForPayment = itemSubTotal - discount;
  const toPay = subTotalForPayment + gstTax;

  return (
    <>
      <div className="flex flex-col min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white border-b sticky top-0 z-20">
          <div className="max-w-md mx-auto flex items-center px-4 py-4">
            <button onClick={() => router.push('/take-away')} className="p-2 -ml-2 hover:bg-gray-100 rounded-full">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="flex-1 text-center font-semibold">Checkout</h1>
            <div className="w-9" />
          </div>
        </header>

        <main className="flex-grow pb-28">
          <div className="max-w-md mx-auto p-4 space-y-4">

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
              disabled={isProcessing}
              className="w-full bg-gray-900 text-white font-medium py-4 rounded-full flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isProcessing ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <span>Continue</span>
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
    </>
  );
}
