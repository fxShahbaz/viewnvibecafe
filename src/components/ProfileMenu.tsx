

'use client';

import { X, ChevronRight, Home, Briefcase, Pencil, LogOut, ShieldCheck, Edit, Mail, Lock, Save, User as UserIcon, Loader2, Package, History, XCircle, Repeat, Trash2, Phone, MessageSquare, Star, Store, MapPin, ChefHat, Truck, CheckCircle2, Clock } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { supabase, signInWithEmail, signUpWithEmail, resetPassword, signOut, Timestamp, toTimestamp } from '@/lib/supabase';
import dynamic from 'next/dynamic';
import { useSettings } from '@/contexts/SettingsContext';
import { useDisableScroll } from '@/hooks/useDisableScroll';

const AddressModal = dynamic(() => import('./AddressModal').then(mod => mod.AddressModal));
const FeedbackModal = dynamic(() => import('./FeedbackModal').then(mod => mod.FeedbackModal));

const GoogleIcon = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="20px" height="20px" {...props}>
        <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12s5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z" />
        <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z" />
        <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.222,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z" />
        <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.574l6.19,5.238C39.99,35.631,44,29.5,44,24C44,22.659,43.862,21.35,43.611,20.083z" />
    </svg>
);


interface CartItem {
    name: string;
    quantity: number;
    price: number;
}
interface ProfileMenuProps {
    isOpen: boolean;
    onClose: () => void;
    setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
}

interface Order {
    id: string;
    order_id: string;
    items: string;
    total: number;
    status: string;
    created_at: string;
    cart?: any[];
    seen?: boolean;
}

interface Address {
    type: 'Home' | 'Work' | 'Other';
    address: string;
    phone?: string;
    name?: string;
    location?: {
        latitude: number;
        longitude: number;
    }
}


interface UserData {
    id: string;
    name: string;
    email: string;
    phone?: string;
    addresses?: Address[];
}

interface SupabaseUser {
    id: string;
    email?: string;
    user_metadata?: {
        display_name?: string;
        name?: string;
    };
}

const OrderHistoryCard = ({ orderId, date, items, total, onRepeat, status, order }) => {

    const getStatusConfig = (status, seen) => {
        switch (status) {
            case 'Accept Order':
                return {
                    label: seen === false ? 'Awaiting Confirmation' : 'Preparing',
                    icon: ChefHat,
                    className: 'text-orange-600 bg-orange-50',
                    textClass: 'text-orange-600'
                };
            case 'On its way':
                return {
                    label: 'Out for Delivery',
                    icon: Truck,
                    className: 'text-blue-600 bg-blue-50',
                    textClass: 'text-blue-600'
                };
            case 'Delivered':
                return {
                    label: 'Delivered',
                    icon: CheckCircle2,
                    className: 'text-green-600 bg-green-50',
                    textClass: 'text-green-600'
                };
            case 'Declined':
                return {
                    label: 'Declined',
                    icon: XCircle,
                    className: 'text-red-600 bg-red-50',
                    textClass: 'text-red-600'
                };
            default:
                return {
                    label: status,
                    icon: Clock,
                    className: 'text-gray-600 bg-gray-50',
                    textClass: 'text-gray-600'
                };
        }
    };

    const config = getStatusConfig(status, order.seen);
    const StatusIcon = config.icon;

    return (
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm mb-4 hover:shadow-md transition-all duration-300">
            {/* Header */}
            <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center border border-gray-100">
                        <Store className="h-5 w-5 text-gray-700" />
                    </div>
                    <div>
                        <p className="font-bold text-gray-900 text-sm leading-tight">Order #{orderId}</p>
                        <p className="text-[10px] text-gray-500 font-medium">{date}</p>
                    </div>
                </div>
                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${config.className}`}>
                    <StatusIcon className="h-3 w-3" />
                    <span className="text-[10px] font-bold uppercase tracking-wide">{config.label}</span>
                </div>
            </div>

            {/* Items */}
            <div className="pl-[52px] mb-3">
                <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">{items}</p>
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center pt-3 border-t border-gray-50 pl-[52px]">
                <div className="flex flex-col">
                    <span className="text-[10px] text-gray-400 font-medium uppercase">Total Amount</span>
                    <span className="font-bold text-sm text-gray-900">₹{total.toFixed(2)}</span>
                </div>
                {status === 'Delivered' && (
                    <button
                        onClick={onRepeat}
                        className="flex items-center gap-1.5 text-xs font-bold text-senoa-green hover:text-green-700 transition-colors bg-green-50 hover:bg-green-100 px-3 py-1.5 rounded-lg"
                    >
                        <Repeat className="h-3.5 w-3.5" />
                        Repeat Order
                    </button>
                )}
            </div>
        </div>
    );
};

const InlineAuthForm = ({ onClose }) => {
    const [authActionLoading, setAuthActionLoading] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [authView, setAuthView] = useState<'login' | 'signup' | 'forgotPassword'>('login');
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const resetForm = () => {
        setEmail('');
        setPassword('');
        setName('');
        setError('');
        setSuccessMessage('');
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccessMessage('');
        setAuthActionLoading(true);
        try {
            await signInWithEmail(email, password);
            onClose();
        } catch (err: any) {
            setError(err.message || 'Invalid email or password.');
            console.error(err);
        } finally {
            setAuthActionLoading(false);
        }
    };

    const handleGoogleSignIn = async () => {
        setError('');
        setSuccessMessage('');
        setAuthActionLoading(true);
        try {
            // Store the current URL to redirect back after OAuth
            sessionStorage.setItem('auth_redirect_url', window.location.pathname);

            const { error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: `${window.location.origin}/auth/callback`
                }
            });

            if (error) throw error;
        } catch (error: any) {
            setError(error.message || 'Failed to sign in with Google. Please try again.');
            console.error(error);
            setAuthActionLoading(false);
        }
    };

    const handleSignUp = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccessMessage('');
        if (password.length < 6) {
            setError('Password must be at least 6 characters long.');
            return;
        }
        setAuthActionLoading(true);
        try {
            const { user } = await signUpWithEmail(email, password, name);

            if (user) {
                const newUserData: UserData = {
                    id: user.id,
                    name: name,
                    email: email,
                    addresses: [],
                };

                await supabase.from('users').insert([newUserData]);
            }
            setSuccessMessage('Account created! Please check your email to verify.');
        } catch (err: any) {
            if (err.message?.includes('already registered')) {
                setError('This email address is already in use.');
            } else {
                setError(err.message || 'Failed to create an account. Please try again.');
            }
            console.error(err);
        } finally {
            setAuthActionLoading(false);
        }
    };

    const handlePasswordReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccessMessage('');
        setAuthActionLoading(true);
        try {
            await resetPassword(email);
            setSuccessMessage('Password reset email sent! Check your inbox.');
        } catch (err: any) {
            setError(err.message || 'Could not send password reset email. Please check the address.');
            console.error(err);
        } finally {
            setAuthActionLoading(false);
        }
    };


    return (
        <div className="bg-white p-4 rounded-lg shadow-sm">
            {authView === 'login' && (
                <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                        <h3 className="text-xl font-bold mb-1">Login</h3>
                        <p className="text-xs text-muted-foreground">Welcome back!</p>
                    </div>
                    <div>
                        <label className="sr-only">Email</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full border rounded-md px-3 py-2 pl-10 text-sm focus:ring-2 focus:ring-green-500 outline-none" />
                        </div>
                    </div>
                    <div>
                        <label className="sr-only">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required className="w-full border rounded-md px-3 py-2 pl-10 text-sm focus:ring-2 focus:ring-green-500 outline-none" />
                        </div>
                        <div className="text-right mt-1">
                            <button type="button" onClick={() => { setAuthView('forgotPassword'); resetForm(); }} className="text-xs font-semibold text-senoa-green hover:underline">
                                Forgot Password?
                            </button>
                        </div>
                    </div>
                    {error && <p className="text-red-500 text-xs text-center">{error}</p>}
                    <button type="submit" disabled={authActionLoading} className="w-full bg-senoa-green text-white font-bold py-2 px-4 rounded-md hover:bg-senoa-green-dark transition disabled:opacity-50">
                        {authActionLoading ? <Loader2 className="animate-spin h-4 w-4 mx-auto" /> : 'LOGIN'}
                    </button>
                    <div className="relative flex py-2 items-center">
                        <div className="flex-grow border-t border-gray-200"></div>
                        <span className="flex-shrink mx-2 text-xs text-gray-400">OR</span>
                        <div className="flex-grow border-t border-gray-200"></div>
                    </div>
                    <button type="button" onClick={handleGoogleSignIn} disabled={authActionLoading} className="w-full bg-white text-gray-700 font-semibold py-2 px-4 rounded-md border hover:bg-gray-50 transition disabled:opacity-50 flex items-center justify-center space-x-2">
                        <GoogleIcon />
                        <span>Continue with Google</span>
                    </button>
                    <p className="text-xs text-center text-muted-foreground">
                        Don't have an account?{' '}
                        <button type="button" onClick={() => { setAuthView('signup'); resetForm(); }} className="font-semibold text-senoa-green">Sign Up</button>
                    </p>
                </form>
            )}
            {authView === 'signup' && (
                <form onSubmit={handleSignUp} className="space-y-4">
                    <div>
                        <h3 className="text-xl font-bold mb-1">Sign Up</h3>
                        <p className="text-xs text-muted-foreground">Create your account.</p>
                    </div>
                    <div>
                        <label className="sr-only">Name</label>
                        <div className="relative">
                            <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <input type="text" placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} required className="w-full border rounded-md px-3 py-2 pl-10 text-sm focus:ring-2 focus:ring-green-500 outline-none" />
                        </div>
                    </div>
                    <div>
                        <label className="sr-only">Email</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full border rounded-md px-3 py-2 pl-10 text-sm focus:ring-2 focus:ring-green-500 outline-none" />
                        </div>
                    </div>
                    <div>
                        <label className="sr-only">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <input type="password" placeholder="Password (min. 6 characters)" value={password} onChange={e => setPassword(e.target.value)} required className="w-full border rounded-md px-3 py-2 pl-10 text-sm focus:ring-2 focus:ring-green-500 outline-none" />
                        </div>
                    </div>
                    {error && <p className="text-red-500 text-xs text-center">{error}</p>}
                    {successMessage && <p className="text-senoa-green text-xs text-center">{successMessage}</p>}
                    <button type="submit" disabled={authActionLoading} className="w-full bg-senoa-green text-white font-bold py-2 px-4 rounded-md hover:bg-senoa-green-dark transition disabled:opacity-50">
                        {authActionLoading ? <Loader2 className="animate-spin h-4 w-4 mx-auto" /> : 'SIGN UP'}
                    </button>
                    <p className="text-xs text-center text-muted-foreground">
                        Already have an account?{' '}
                        <button type="button" onClick={() => { setAuthView('login'); resetForm(); }} className="font-semibold text-senoa-green">Login</button>
                    </p>
                </form>
            )}
            {authView === 'forgotPassword' && (
                <form onSubmit={handlePasswordReset} className="space-y-4">
                    <div>
                        <h3 className="text-xl font-bold mb-1">Reset Password</h3>
                        <p className="text-xs text-muted-foreground">Enter your email to get a reset link.</p>
                    </div>
                    <div>
                        <label className="sr-only">Email</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full border rounded-md px-3 py-2 pl-10 text-sm focus:ring-2 focus:ring-green-500 outline-none" />
                        </div>
                    </div>
                    {error && <p className="text-red-500 text-xs text-center">{error}</p>}
                    {successMessage && <p className="text-senoa-green text-xs text-center">{successMessage}</p>}
                    <button type="submit" disabled={authActionLoading} className="w-full bg-senoa-green text-white font-bold py-2 px-4 rounded-md hover:bg-senoa-green-dark transition disabled:opacity-50">
                        {authActionLoading ? <Loader2 className="animate-spin h-4 w-4 mx-auto" /> : 'SEND RESET LINK'}
                    </button>
                    <p className="text-xs text-center text-muted-foreground">
                        Remembered your password?{' '}
                        <button type="button" onClick={() => { setAuthView('login'); resetForm(); }} className="font-semibold text-senoa-green">Login</button>
                    </p>
                </form>
            )}
        </div>
    );
};

export function ProfileMenu({ isOpen, onClose, setCart }: ProfileMenuProps) {
    const [user, setUser] = useState<SupabaseUser | null>(null);
    const [userData, setUserData] = useState<UserData | null>(null);
    const [loading, setLoading] = useState(true);
    const [authActionLoading, setAuthActionLoading] = useState(false);
    const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
    const { settings } = useSettings();

    // Disable scroll when profile menu is open
    useDisableScroll(isOpen);

    const [activeOrders, setActiveOrders] = useState<Order[]>([]);
    const [pastOrders, setPastOrders] = useState<Order[]>([]);

    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [editingName, setEditingName] = useState('');
    const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
    const [addressToEdit, setAddressToEdit] = useState<{ address: Address, index: number } | null>(null);
    const [showAllOrders, setShowAllOrders] = useState(false);

    // Delete confirmation modal state
    const [deleteConfirmation, setDeleteConfirmation] = useState<{ isOpen: boolean; addressIndex: number | null }>({
        isOpen: false,
        addressIndex: null
    });
    const [isDeleting, setIsDeleting] = useState(false);


    const router = useRouter();
    const pathname = usePathname();

    // Cache key constants
    const CACHE_KEYS = {
        USER_DATA: 'cached_user_data',
        ACTIVE_ORDERS: 'cached_active_orders',
        PAST_ORDERS: 'cached_past_orders',
        CACHE_TIME: 'profile_cache_time',
    };

    const CACHE_TTL = 1000 * 60 * 30; // 30 minutes for profile data

    // Load from cache immediately
    const loadFromCache = () => {
        try {
            const cacheTime = localStorage.getItem(CACHE_KEYS.CACHE_TIME);
            if (!cacheTime) return false;

            const isValid = (Date.now() - parseInt(cacheTime, 10)) < CACHE_TTL;
            if (!isValid) return false;

            const cachedUserData = localStorage.getItem(CACHE_KEYS.USER_DATA);
            const cachedActiveOrders = localStorage.getItem(CACHE_KEYS.ACTIVE_ORDERS);
            const cachedPastOrders = localStorage.getItem(CACHE_KEYS.PAST_ORDERS);

            if (cachedUserData) {
                const parsed = JSON.parse(cachedUserData);
                setUserData(parsed);
                setEditingName(parsed.name || '');
            }
            if (cachedActiveOrders) {
                setActiveOrders(JSON.parse(cachedActiveOrders));
            }
            if (cachedPastOrders) {
                setPastOrders(JSON.parse(cachedPastOrders));
            }

            return true;
        } catch (e) {
            console.error('Cache read error:', e);
            return false;
        }
    };

    // Save to cache
    const saveToCache = (userData: UserData | null, activeOrders: Order[], pastOrders: Order[]) => {
        try {
            if (userData) {
                localStorage.setItem(CACHE_KEYS.USER_DATA, JSON.stringify(userData));
            }
            localStorage.setItem(CACHE_KEYS.ACTIVE_ORDERS, JSON.stringify(activeOrders));
            localStorage.setItem(CACHE_KEYS.PAST_ORDERS, JSON.stringify(pastOrders));
            localStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
        } catch (e) {
            console.error('Cache write error:', e);
        }
    };

    // Clear cache on logout
    const clearCache = () => {
        try {
            localStorage.removeItem(CACHE_KEYS.USER_DATA);
            localStorage.removeItem(CACHE_KEYS.ACTIVE_ORDERS);
            localStorage.removeItem(CACHE_KEYS.PAST_ORDERS);
            localStorage.removeItem(CACHE_KEYS.CACHE_TIME);
        } catch (e) {
            console.error('Cache clear error:', e);
        }
    };

    useEffect(() => {
        // Get initial session
        const getSession = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            setUser(session?.user ?? null);

            // Load from cache immediately if user exists
            if (session?.user) {
                const hasCache = loadFromCache();
                if (hasCache) {
                    setLoading(false);
                }
            } else {
                setLoading(false);
            }
        };
        getSession();

        // Listen for auth changes - only clear data on explicit logout
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            console.log('ProfileMenu auth event:', event);

            if (event === 'SIGNED_OUT') {
                // Only clear everything on explicit sign out
                setUser(null);
                setUserData(null);
                setActiveOrders([]);
                setPastOrders([]);
                clearCache();
            } else if (session?.user) {
                // Update user on sign in or token refresh
                setUser(session.user);
            }
        });

        // Listen for cart changes in local storage to keep ProfileMenu in sync
        const handleStorageChange = (event: StorageEvent) => {
            if (event.key === 'cart') {
                if (typeof window !== 'undefined') {
                    setCart(JSON.parse(localStorage.getItem('cart') || '[]'));
                }
            }
        };
        window.addEventListener('storage', handleStorageChange);


        return () => {
            subscription.unsubscribe();
            window.removeEventListener('storage', handleStorageChange);
        }
    }, [setCart]);

    // Ref to track if fetch is in progress to prevent duplicate calls
    const isFetchingRef = useRef(false);
    const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

    // Separate fetchData function that can be called by subscription
    const fetchData = useCallback(async (showLoading = true) => {
        // Prevent concurrent fetches
        if (isFetchingRef.current) return;
        isFetchingRef.current = true;

        try {
            if (user) {
                // Load from cache first for instant display
                const hasCache = loadFromCache();
                if (!hasCache && showLoading) {
                    setLoading(true);
                }

                // Fetch fresh data in background
                let fetchedUserData: UserData | null = null;
                try {
                    const { data: userDataResult, error: userError } = await supabase
                        .from('users')
                        .select('*')
                        .eq('id', user.id)
                        .maybeSingle();

                    if (!userError && userDataResult) {
                        fetchedUserData = userDataResult as UserData;
                        setUserData(fetchedUserData);
                        setEditingName(fetchedUserData.name || user.user_metadata?.display_name || '');
                    } else if (userError) {
                        console.warn('[ProfileMenu] Error fetching user data:', userError.message);
                        if (!hasCache) {
                            fetchedUserData = {
                                id: user.id,
                                name: user.user_metadata?.display_name || 'Valued Customer',
                                email: user.email || '',
                                addresses: []
                            };
                            setUserData(fetchedUserData);
                            setEditingName(user.user_metadata?.display_name || '');
                        }
                    }
                } catch (userFetchError) {
                    console.warn('[ProfileMenu] User fetch exception:', userFetchError);
                }

                // Fetch orders
                try {
                    const { data: ordersData, error: ordersError } = await supabase
                        .from('orders')
                        .select('*')
                        .eq('customer->>uid', user.id)
                        .order('created_at', { ascending: false });

                    let activeOrdersData: Order[] = [];
                    let pastOrdersData: Order[] = [];

                    if (!ordersError && ordersData) {
                        const allOrders = ordersData as Order[];
                        activeOrdersData = allOrders.filter(o => o.status !== 'Delivered' && o.status !== 'Declined');
                        pastOrdersData = allOrders.filter(o => o.status === 'Delivered' || o.status === 'Declined');
                        setActiveOrders(activeOrdersData);
                        setPastOrders(pastOrdersData);
                    } else if (ordersError) {
                        console.warn('[ProfileMenu] Error fetching orders:', ordersError.message);
                    }

                    // Save to cache with fresh data (not stale closure)
                    if (fetchedUserData) {
                        saveToCache(fetchedUserData, activeOrdersData, pastOrdersData);
                    }
                } catch (ordersFetchError) {
                    console.warn('[ProfileMenu] Orders fetch exception:', ordersFetchError);
                }
            } else {
                setUserData(null);
                setActiveOrders([]);
                setPastOrders([]);
            }
        } catch (error) {
            console.error('[ProfileMenu] fetchData error:', error);
        } finally {
            setLoading(false);
            isFetchingRef.current = false;
        }
    }, [user]);

    // Fetch data when modal opens
    useEffect(() => {
        if (!isOpen || !user) return;

        fetchData(true);
    }, [isOpen, user, fetchData]);

    // Separate useEffect for real-time subscription (stable, doesn't depend on isOpen)
    useEffect(() => {
        if (!user) return;

        const ordersChannel = supabase
            .channel(`profile-orders-${user.id}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'orders',
                    filter: `customer->>uid=eq.${user.id}`
                },
                () => {
                    // Debounce the fetch to prevent rapid re-fetches
                    if (debounceTimerRef.current) {
                        clearTimeout(debounceTimerRef.current);
                    }
                    debounceTimerRef.current = setTimeout(() => {
                        fetchData(false); // Don't show loading on subscription updates
                    }, 500);
                }
            )
            .subscribe();

        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
            supabase.removeChannel(ordersChannel);
        };
    }, [user, fetchData]);

    const handleUpdateProfile = async () => {
        if (!user || !editingName.trim()) return;

        try {
            // Update in Supabase users table
            const { error } = await supabase
                .from('users')
                .update({ name: editingName })
                .eq('id', user.id);

            if (error) throw error;

            // Update auth user metadata
            await supabase.auth.updateUser({
                data: { display_name: editingName }
            });

            setUserData(prev => prev ? { ...prev, name: editingName } : null);
            setIsEditingProfile(false);
        } catch (error) {
            console.error("Error updating profile:", error);
        }
    };

    const handleAddressSave = async (newAddress: Address) => {
        if (!user) return;

        try {
            const { data: userDoc, error: fetchError } = await supabase
                .from('users')
                .select('addresses')
                .eq('id', user.id)
                .single();

            if (fetchError) throw fetchError;

            let updatedAddresses = userDoc?.addresses || [];

            if (addressToEdit !== null) {
                // Editing existing address
                updatedAddresses[addressToEdit.index] = newAddress;
            } else {
                // Adding new address
                updatedAddresses = [...updatedAddresses, newAddress];
            }

            const { error: updateError } = await supabase
                .from('users')
                .update({ addresses: updatedAddresses })
                .eq('id', user.id);

            if (updateError) throw updateError;

            setUserData(prev => prev ? { ...prev, addresses: updatedAddresses } : null);
        } catch (error) {
            console.error("Error saving address:", error);
        }

        setAddressToEdit(null);
        setIsAddressModalOpen(false);
    };

    const handleEditAddress = (address: Address, index: number) => {
        setAddressToEdit({ address, index });
        setIsAddressModalOpen(true);
    };

    // Show delete confirmation modal
    const handleDeleteAddress = (index: number) => {
        setDeleteConfirmation({ isOpen: true, addressIndex: index });
    };

    // Actually delete the address after confirmation
    const confirmDeleteAddress = async () => {
        if (!user || deleteConfirmation.addressIndex === null) return;

        setIsDeleting(true);
        const index = deleteConfirmation.addressIndex;

        try {
            // Get current addresses from userData state (not from DB)
            const currentAddresses = userData?.addresses || [];
            const updatedAddresses = currentAddresses.filter((_, i) => i !== index);

            // Update in database
            const { error: updateError } = await supabase
                .from('users')
                .update({ addresses: updatedAddresses })
                .eq('id', user.id);

            if (updateError) throw updateError;

            // Update local state immediately
            setUserData(prev => prev ? { ...prev, addresses: updatedAddresses } : null);

            // Update cache
            const cachedData = localStorage.getItem('cached_user_data');
            if (cachedData) {
                const parsed = JSON.parse(cachedData);
                parsed.addresses = updatedAddresses;
                localStorage.setItem('cached_user_data', JSON.stringify(parsed));
            }
        } catch (error) {
            console.error("Error deleting address:", error);
        } finally {
            setIsDeleting(false);
            setDeleteConfirmation({ isOpen: false, addressIndex: null });
        }
    };

    const handleLogout = async () => {
        setAuthActionLoading(true);
        await signOut();
        localStorage.removeItem('cart');
        localStorage.removeItem('cached_user_data'); // Clear profile cache
        clearCache();
        setCart([]);
        setAuthActionLoading(false);
    };

    const handleRepeatOrder = (order: Order) => {
        const cartItems = order.cart || [];
        if (cartItems.length > 0) {
            setCart(cartItems);
            localStorage.setItem('cart', JSON.stringify(cartItems));
            onClose();
            const targetPath = pathname.includes('/take-away') ? '/take-away/checkout' : '/delivery/checkout';
            router.push(targetPath);
        } else {
            alert("Sorry, we couldn't find the items for this order to repeat it.");
        }
    }

    return (
        <>
            <AddressModal
                isOpen={isAddressModalOpen}
                onClose={() => {
                    setIsAddressModalOpen(false);
                    setAddressToEdit(null);
                }}
                onAddressSelect={(addr) => { /* Not used here */ }}
                onAddressSave={handleAddressSave}
                addressToEdit={addressToEdit?.address}
            />

            <FeedbackModal
                isOpen={isFeedbackModalOpen}
                onClose={() => setIsFeedbackModalOpen(false)}
                customerInfo={{
                    name: userData?.name || user?.user_metadata?.display_name,
                    phone: userData?.phone
                }}
            />

            {/* Delete Confirmation Modal */}
            {deleteConfirmation.isOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-[120] flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden">
                        <div className="p-6 text-center">
                            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Trash2 className="h-8 w-8 text-red-500" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Address?</h3>
                            <p className="text-sm text-gray-500 mb-6">
                                This address will be permanently removed from your saved addresses.
                            </p>
                            <div className="flex space-x-3">
                                <button
                                    onClick={() => setDeleteConfirmation({ isOpen: false, addressIndex: null })}
                                    className="flex-1 px-4 py-2.5 text-sm font-semibold rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
                                    disabled={isDeleting}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmDeleteAddress}
                                    disabled={isDeleting}
                                    className="flex-1 px-4 py-2.5 text-sm font-semibold rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center"
                                >
                                    {isDeleting ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        'Delete'
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div
                className={`fixed inset-0 bg-black bg-opacity-50 z-[90] transition-opacity md:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    }`}
                onClick={onClose}
            ></div>

            <div
                className={`fixed top-0 right-0 h-full w-full max-w-md bg-gray-100 text-foreground shadow-lg z-[100] transform transition-transform ease-in-out duration-300 flex flex-col ${isOpen ? 'translate-x-0' : 'translate-x-full'
                    }`}
            >
                <div className="p-4 border-b bg-white">
                    <div className="flex justify-between items-center">
                        <h2 className="text-lg font-bold">My Account</h2>
                        <button onClick={onClose} className="p-2">
                            <X className="h-6 w-6" />
                        </button>
                    </div>
                </div>

                <div className="flex-grow overflow-y-auto p-4">
                    {loading ? (
                        <div className="flex items-center justify-center h-full">
                            <Loader2 className="animate-spin h-8 w-8 text-gray-400" />
                        </div>
                    ) : !user ? (
                        <InlineAuthForm onClose={onClose} />
                    ) : (
                        <div>
                            <div className="bg-white p-4 rounded-lg shadow-sm mb-4">
                                {isEditingProfile ? (
                                    <div className="space-y-3">
                                        <input
                                            type="text"
                                            value={editingName}
                                            onChange={(e) => setEditingName(e.target.value)}
                                            className="w-full border rounded-md px-3 py-2 text-base font-bold focus:ring-2 focus:ring-green-500 outline-none"
                                        />
                                        <div className="flex space-x-2">
                                            <button onClick={() => setIsEditingProfile(false)} className="w-1/2 text-sm font-semibold p-2 rounded-lg bg-gray-200 hover:bg-gray-300">Cancel</button>
                                            <button onClick={handleUpdateProfile} className="w-1/2 text-sm font-semibold p-2 rounded-lg bg-senoa-green text-white hover:bg-senoa-green-dark flex items-center justify-center">
                                                <Save className="h-4 w-4 mr-2" /> Save
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-bold text-lg text-gray-900">{userData?.name || 'Valued Customer'}</p>
                                            <p className="text-sm text-gray-500">{userData?.email || user.email}</p>
                                        </div>
                                        <button
                                            onClick={() => setIsEditingProfile(true)}
                                            className="text-senoa-green text-xs font-bold uppercase tracking-wider flex items-center bg-green-50 px-3 py-1.5 rounded-full hover:bg-green-100 transition-colors"
                                        >
                                            <Edit className="h-3 w-3 mr-1.5" />
                                            Edit
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Quick Actions */}
                            <div className="grid grid-cols-2 gap-3 mb-6">
                                <a
                                    href={`tel:${settings?.phone}`}
                                    className="flex items-center justify-center gap-2 p-3 rounded-xl bg-orange-50 border border-orange-100 text-orange-700 hover:bg-orange-100 transition-colors"
                                >
                                    <div className="w-8 h-8 rounded-full bg-orange-200 flex items-center justify-center shrink-0">
                                        <Phone className="h-4 w-4 text-orange-700" />
                                    </div>
                                    <div className="text-left">
                                        <p className="text-xs font-semibold uppercase tracking-wide opacity-70">Support</p>
                                        <p className="text-sm font-bold">Call Us</p>
                                    </div>
                                </a>
                                <button
                                    onClick={() => setIsFeedbackModalOpen(true)}
                                    className="flex items-center justify-center gap-2 p-3 rounded-xl bg-blue-50 border border-blue-100 text-blue-700 hover:bg-blue-100 transition-colors"
                                >
                                    <div className="w-8 h-8 rounded-full bg-blue-200 flex items-center justify-center shrink-0">
                                        <Star className="h-4 w-4 text-blue-700" />
                                    </div>
                                    <div className="text-left">
                                        <p className="text-xs font-semibold uppercase tracking-wide opacity-70">Review</p>
                                        <p className="text-sm font-bold">Rate Us</p>
                                    </div>
                                </button>
                            </div>


                            <div className="mb-4">
                                <h3 className="text-base font-semibold flex items-center mb-2">
                                    <Package className="h-4 w-4 mr-2 text-blue-600" /> Active Orders
                                </h3>
                                {activeOrders.length > 0 ? activeOrders.map(order => (
                                    <OrderHistoryCard
                                        key={order.id}
                                        order={order}
                                        orderId={order.order_id}
                                        date={new Date(order.created_at).toLocaleString()}
                                        items={order.items}
                                        total={order.total}
                                        onRepeat={() => handleRepeatOrder(order)}
                                        status={order.status}
                                    />
                                )) : <p className="text-sm text-muted-foreground bg-white p-4 rounded-lg text-center">No active orders.</p>
                                }
                            </div>

                            <div className="mb-4">
                                <h3 className="text-base font-semibold flex items-center mb-2">
                                    <History className="h-4 w-4 mr-2 text-purple-600" /> Order History
                                </h3>
                                {pastOrders.length > 0 ? (
                                    <>
                                        {pastOrders.slice(0, showAllOrders ? pastOrders.length : 2).map(order => (
                                            <OrderHistoryCard
                                                key={order.id}
                                                order={order}
                                                orderId={order.order_id}
                                                date={new Date(order.created_at).toLocaleString()}
                                                items={order.items}
                                                total={order.total}
                                                onRepeat={() => handleRepeatOrder(order)}
                                                status={order.status}
                                            />
                                        ))}
                                        {pastOrders.length > 2 && !showAllOrders && (
                                            <button
                                                onClick={() => setShowAllOrders(true)}
                                                className="w-full text-center text-sm font-semibold text-senoa-green py-2"
                                            >
                                                Show More
                                            </button>
                                        )}
                                    </>
                                ) : <p className="text-sm text-muted-foreground bg-white p-4 rounded-lg text-center">No past orders found.</p>
                                }
                            </div>

                            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-4">
                                <h4 className="font-bold text-sm mb-4 text-gray-900 flex items-center">
                                    <MapPin className="h-4 w-4 mr-2 text-red-500" /> Saved Addresses
                                </h4>
                                <div className="space-y-3">
                                    {userData?.addresses && userData.addresses.length > 0 ? userData.addresses.map((addr, index) => (
                                        <div key={index} className="group relative bg-gray-50 hover:bg-white border border-transparent hover:border-gray-200 rounded-xl p-3 transition-all duration-200">
                                            <div className="flex items-start gap-3">
                                                <div className="w-8 h-8 rounded-full bg-white border border-gray-100 flex items-center justify-center shadow-sm shrink-0">
                                                    {addr.type === 'Home' ?
                                                        <Home className="h-4 w-4 text-gray-600" /> :
                                                        <Briefcase className="h-4 w-4 text-gray-600" />
                                                    }
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex justify-between items-start">
                                                        <p className="font-bold text-sm text-gray-800">{addr.type} <span className="text-gray-400 font-normal ml-1">({addr.name})</span></p>
                                                    </div>
                                                    <p className="text-xs text-gray-500 mt-0.5 leading-relaxed line-clamp-2">{addr.address}</p>
                                                </div>

                                                <div className="flex flex-col gap-1 ml-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                                                    <button onClick={() => handleEditAddress(addr, index)} className="p-1.5 bg-white rounded-md text-gray-500 hover:text-senoa-green hover:shadow-sm border border-transparent hover:border-gray-100 transition-all">
                                                        <Edit size={14} />
                                                    </button>
                                                    <button onClick={() => handleDeleteAddress(index)} className="p-1.5 bg-white rounded-md text-gray-500 hover:text-red-500 hover:shadow-sm border border-transparent hover:border-gray-100 transition-all">
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )) : (
                                        <div className="text-center py-6 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                                            <MapPin className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                                            <p className="text-xs text-gray-500">No saved addresses yet</p>
                                        </div>
                                    )}
                                </div>
                                <button
                                    onClick={() => { setAddressToEdit(null); setIsAddressModalOpen(true); }}
                                    className="w-full mt-4 flex items-center justify-center gap-2 py-2.5 text-sm font-bold text-senoa-green bg-green-50 hover:bg-green-100 rounded-lg transition-colors border border-green-100"
                                >
                                    <MapPin className="h-4 w-4" />
                                    ADD NEW ADDRESS
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {user && (
                    <div className="p-4 border-t bg-white">
                        <button
                            onClick={handleLogout}
                            disabled={authActionLoading}
                            className="w-full bg-red-500 text-white font-semibold py-2 px-4 rounded-md text-sm text-center flex items-center justify-center space-x-2 disabled:opacity-50"
                        >
                            <LogOut className="h-4 w-4" />
                            <span>{authActionLoading ? 'Logging out...' : 'LOGOUT'}</span>
                        </button>
                    </div>
                )}

            </div >
        </>
    );
}
