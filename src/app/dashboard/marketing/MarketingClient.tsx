'use client';



import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LogOut, ShieldAlert, Send, Loader2, CheckCircle, Settings, X, Save, Type, FileText, Users, TrendingUp, Download, IndianRupee, Hash, Calendar, Info, BarChart3, Lightbulb, Target, MessageCircle, BarChartHorizontal, Megaphone, Mail, ChevronLeft, ChevronRight, Award, CreditCard, Truck, QrCode, Tag, MessageSquare as FeedbackIcon, MessageCircle as WhatsAppIcon, Plus, UserPlus, ClipboardList, ChevronDown } from 'lucide-react';
import Image from 'next/image';
import { supabase, Timestamp, toTimestamp, signOut } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { sendPromotionalEmail } from '@/ai/flows/send-email-flow';
import { MarketingPageSkeleton } from '@/components/skeletons/MarketingPageSkeleton';
import { utils, writeFile } from 'xlsx';
import nextDynamic from 'next/dynamic';

const ConfirmationModal = nextDynamic(() => import('@/components/ConfirmationModal').then(mod => mod.ConfirmationModal));
const CustomerExportModal = nextDynamic(() => import('@/components/CustomerExportModal').then(mod => mod.CustomerExportModal));


const ApiSettingsModal = ({ isOpen, onClose, apiKey, setApiKey, onSave, isSaving }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-gray-100" onClick={e => e.stopPropagation()}>
                <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-white/50 backdrop-blur rounded-t-2xl">
                    <h2 className="text-lg font-bold text-gray-900">API Key Settings</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors"><X size={24} /></button>
                </div>
                <div className="p-6 space-y-4">
                    <p className="text-sm text-gray-600 leading-relaxed">
                        Enter your SendGrid API key here. This key will be stored securely and used to send emails on your behalf.
                        You can get your free key from the <a href="https://signup.sendgrid.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline font-medium">SendGrid website</a>.
                    </p>
                    <div className="relative">
                        <input
                            type="password"
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            placeholder="Paste your SendGrid API Key"
                            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all"
                        />
                    </div>
                </div>
                <div className="p-5 flex justify-end space-x-3 bg-gray-50/50 rounded-b-2xl border-t border-gray-100">
                    <button onClick={onClose} disabled={isSaving} className="px-4 py-2 text-sm font-semibold rounded-xl border border-gray-200 hover:bg-gray-100 transition-colors disabled:opacity-50">Cancel</button>
                    <button onClick={onSave} disabled={isSaving} className="px-4 py-2 text-sm font-semibold rounded-xl bg-gray-900 text-white hover:bg-gray-800 flex items-center justify-center w-32 transition-colors shadow-lg shadow-gray-900/10 disabled:opacity-50">
                        {isSaving ? <Loader2 className="animate-spin h-5 w-5" /> : 'Save Key'}
                    </button>
                </div>
            </div>
        </div>
    );
};

const AccessDenied = () => (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-4">
        <ShieldAlert className="h-12 w-12 text-red-500 mb-4" />
        <h1 className="text-xl font-bold text-gray-800">Access Denied</h1>
        <p className="text-muted-foreground text-sm mt-2">You do not have permission to view this page.</p>
    </div>
);


const growthHacks = [
    {
        title: 'Welcome Campaign',
        content: 'Thank them for visiting / ordering → Share a 10% off coupon for the next order.',
        why: 'Encourages repeat business right from the first interaction.',
        imageUrl: '/images/marketing-welcome-campaign.webp',
        imageHint: 'welcome gift',
        offer: '10% OFF'
    },
    {
        title: 'Birthday & Anniversary Specials',
        content: '“Happy Birthday 🎉! Celebrate with our free dessert on your order today.”',
        why: 'Customers feel special → higher chance of visiting again.',
        imageUrl: '/images/marketing-birthday-special.webp',
        imageHint: 'birthday gift',
        offer: 'FREE DESSERT'
    },
    {
        title: 'Weekend Flash Sale',
        content: '“🔥 Weekend Special: Buy 1 Biryani, Get 1 Free (Friday–Sunday only). Limited orders, hurry!”',
        why: 'Creates urgency + boosts weekend sales.',
        imageUrl: '/images/marketing-weekend-sale.webp',
        imageHint: 'weekend sale',
        offer: 'BUY 1 GET 1'
    },
    {
        title: 'Festival Campaigns',
        content: '“Celebrate Diwali with our Festive Thali ✨ Pre-order now and get 15% off.”',
        why: 'Customers expect special menus & offers during festivals.',
        imageUrl: '/images/marketing-festival-campaign.webp',
        imageHint: 'festival food',
        offer: '15% OFF'
    },
    {
        title: 'Loyalty Reward Campaign',
        content: '“You’ve ordered 5 times with us! 🎁 Your next starter is on us.”',
        why: 'Builds long-term loyalty & repeat orders.',
        imageUrl: '/images/marketing-loyalty-reward.webp',
        imageHint: 'loyalty reward',
        offer: 'FREE STARTER'
    },
    {
        title: 'Re-engagement Campaign',
        content: '“We miss you! Come back and enjoy 20% off on your next order. Use code: WEMISSYOU.”',
        why: 'Brings back customers who haven’t ordered in 30+ days.',
        imageUrl: '/images/marketing-reengagement.webp',
        imageHint: 're-engagement',
        offer: '20% OFF'
    },
    {
        title: 'New Menu Launch',
        content: '“Introducing our new Butter Chicken Pizza 🍕🔥 Available this weekend. Reply ‘YES’ to book your table.”',
        why: 'Creates excitement & curiosity.',
        imageUrl: '/images/marketing-new-menu.webp',
        imageHint: 'new menu item',
        offer: 'NEW ITEM'
    },
    {
        title: 'Feedback Campaign',
        content: '“How was your meal today? Rate us 1–5 🌟. Share your feedback & get 10% off your next order.”',
        why: 'Improves online reputation + encourages repeat purchase.',
        imageUrl: '/images/marketing-feedback-campaign.webp',
        imageHint: 'customer feedback',
        offer: 'GET 10% OFF'
    },
    {
        title: 'Event Promotion',
        content: '“Live Music Night 🎶 at View N Vibe this Saturday! Book your table now.”',
        why: 'Boosts dine-in sales & creates community buzz.',
        imageUrl: '/images/marketing-event-promotion.webp',
        imageHint: 'live music event',
        offer: 'LIVE MUSIC'
    }
];

const smartAddons = [
    {
        title: 'Join Loyalty Program',
        description: 'Reward repeat customers with points, discounts, and exclusive offers to keep them coming back.',
        imageUrl: '/images/marketing-loyalty-program.webp',
        imageHint: 'loyalty program',
        icon: <Award size={16} />,
        whatsappMessage: "Hi, I'm interested in the Loyalty Program add-on for my restaurant."
    },
    {
        title: 'Payment Integration',
        description: 'Accept secure online payments seamlessly with multiple options like UPI, cards, and wallets.',
        imageUrl: '/images/marketing-payment-integration.webp',
        imageHint: 'payment integration',
        icon: <CreditCard size={16} />,
        whatsappMessage: "Hi, I'm interested in the Payment Integration add-on for my restaurant."
    },
    {
        title: 'Delivery Integration',
        description: 'Connect with top delivery partners to manage and track orders smoothly in one place.',
        imageUrl: '/images/marketing-delivery-integration.webp',
        imageHint: 'delivery integration',
        icon: <Truck size={16} />,
        whatsappMessage: "Hi, I'm interested in the Delivery Integration add-on for my restaurant."
    },
    {
        title: 'Order via Table QR Code',
        description: 'Let diners scan a QR code to view the menu, place orders, and pay contactless and hassle-free.',
        imageUrl: '/images/marketing-qr-order.webp',
        imageHint: 'qr code order',
        icon: <QrCode size={16} />,
        whatsappMessage: "Hi, I'm interested in the Table QR Code Ordering add-on for my restaurant."
    },
    {
        title: 'Customizable Coupon Codes',
        description: 'Create and share unique discount codes to attract customers and boost repeat sales',
        imageUrl: '/images/marketing-coupon-codes.webp',
        imageHint: 'coupon codes',
        icon: <Tag size={16} />,
        whatsappMessage: "Hi, I'm interested in the Customizable Coupon Codes add-on for my restaurant."
    },
    {
        title: 'Feedback Tracking System',
        description: 'Collect and monitor customer reviews to improve service and build stronger loyalty.',
        imageUrl: '/images/marketing-feedback-tracking.webp',
        imageHint: 'feedback system',
        icon: <FeedbackIcon size={16} />,
        whatsappMessage: "Hi, I'm interested in the Feedback Tracking System add-on for my restaurant."
    },
    {
        title: 'WhatsApp Messaging Tool',
        description: 'Instantly connect with your customers through WhatsApp—send offers, order updates, and reminders with just one click.',
        imageUrl: '/images/marketing-whatsapp-tool.webp',
        imageHint: 'whatsapp tool',
        icon: <WhatsAppIcon size={16} />,
        whatsappMessage: "Hi, I'm interested in the WhatsApp Messaging Tool add-on for my restaurant."
    }
];


const MarketingPage = () => {
    const router = useRouter();
    const { user, loading } = useAuth();
    const [dataLoading, setDataLoading] = useState(true);
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [manualEmails, setManualEmails] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [feedbackMessage, setFeedbackMessage] = useState({ type: '', text: '' });

    const [isApiModalOpen, setIsApiModalOpen] = useState(false);
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [sendgridApiKey, setSendgridApiKey] = useState('');
    const [isSavingApiKey, setIsSavingApiKey] = useState(false);
    const [growthCarouselIndex, setGrowthCarouselIndex] = useState(0);
    const [addonCarouselIndex, setAddonCarouselIndex] = useState(0);

    const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
    const [confirmationModalProps, setConfirmationModalProps] = useState({
        title: '',
        message: '',
        onConfirm: () => { },
    });

    const growthHacksRef = useRef<HTMLDivElement>(null);
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    const handleScrollToGrowthHacks = () => {
        if (growthHacksRef.current) {
            growthHacksRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const showConfirmationModal = (props) => {
        setConfirmationModalProps(props);
        setIsConfirmationModalOpen(true);
    };

    const handleNavigateToAnalytics = () => {
        showConfirmationModal({
            title: 'Navigate to Analytics',
            message: 'Are you sure you want to leave this page and go to the analytics dashboard?',
            onConfirm: () => router.push('/dashboard/analytics'),
        });
    };

    useEffect(() => {
        if (!loading && !user) {
            router.push('/dashboard/login');
        }
    }, [user, loading, router]);


    useEffect(() => {
        let ismounted = true;

        const fetchApiKey = async () => {
            if (loading || !user) return;

            // Safety timeout to prevent infinite loading
            const safetyTimeout = setTimeout(() => {
                if (ismounted) setDataLoading(false);
            }, 5000);

            try {
                const { data, error } = await supabase
                    .from('settings')
                    .select('value')
                    .eq('key', 'sendgrid')
                    .single();

                if (!error && data && ismounted) {
                    setSendgridApiKey(data.value?.apiKey || '');
                }
            } catch (error) {
                console.warn("Could not fetch API key from settings. The app will rely on the environment variable as a fallback.", error);
            } finally {
                clearTimeout(safetyTimeout);
                if (ismounted) setDataLoading(false);
            }
        };

        fetchApiKey();

        return () => { ismounted = false; };
    }, [user, loading]);

    const handleSaveApiKey = async () => {
        setIsSavingApiKey(true);
        try {
            const { error } = await supabase
                .from('settings')
                .upsert({ key: 'sendgrid', value: { apiKey: sendgridApiKey } }, { onConflict: 'key' });

            if (error) throw error;
            setIsApiModalOpen(false);
            setFeedbackMessage({ type: 'success', text: 'API Key saved successfully!' });
        } catch (error) {
            console.error('Failed to save API key:', error);
            setFeedbackMessage({ type: 'error', text: 'Failed to save API key. Check database settings.' });
        } finally {
            setIsSavingApiKey(false);
        }
    };


    const handleLogout = async () => {
        await signOut();
        router.push('/dashboard/login');
    };

    const handleSendEmail = async () => {
        if (!subject || !body) {
            setFeedbackMessage({ type: 'error', text: 'Please fill in both subject and body.' });
            return;
        }
        setIsSending(true);
        setFeedbackMessage({ type: '', text: '' });
        try {
            await sendPromotionalEmail({ subject, body, manualEmails });
            setFeedbackMessage({ type: 'success', text: 'Email campaign sent successfully!' });
            setSubject('');
            setBody('');
            setManualEmails('');
        } catch (error) {
            console.error('Failed to send email:', error);
            setFeedbackMessage({ type: 'error', text: 'Failed to send email. Check API key and try again.' });
        } finally {
            setIsSending(false);
        }
    };

    const handleExportCustomers = async (filters) => {
        try {
            const { data: ordersData, error } = await supabase
                .from('orders')
                .select('*');

            if (error) throw error;

            const customerData = new Map();

            ordersData.forEach(order => {
                if (order.customer && order.customer.phone) {
                    const phone = order.customer.phone;
                    const status = order.status; // 'Delivered' or 'Declined'

                    // Determine if we should process this order based on status filter
                    if (filters.orderStatus !== 'All' && filters.orderStatus !== status) {
                        return;
                    }

                    if (!customerData.has(phone)) {
                        customerData.set(phone, {
                            name: order.customer.name,
                            email: order.customer.email || 'N/A',
                            phone: phone,
                            totalSpent: 0,
                            orderCount: 0,
                            lastPurchase: new Date(0)
                        });
                    }

                    const customer = customerData.get(phone);
                    // Only count totals for delivered orders
                    if (status === 'Delivered') {
                        customer.totalSpent += order.total;
                        customer.orderCount += 1;
                        const orderDate = new Date(order.created_at);
                        if (orderDate.getTime() > customer.lastPurchase.getTime()) {
                            customer.lastPurchase = orderDate;
                        }
                    }
                }
            });

            let filteredCustomers = Array.from(customerData.values());

            if (filters.lastPurchaseDate) {
                const filterDate = new Date(filters.lastPurchaseDate);
                // Adjust to the end of the day for '<=' comparison to be inclusive
                if (filters.lastPurchaseCondition === 'lte') {
                    filterDate.setHours(23, 59, 59, 999);
                } else {
                    filterDate.setHours(0, 0, 0, 0);
                }
                const filterTimestamp = filterDate.getTime();

                filteredCustomers = filteredCustomers.filter(c => {
                    const purchaseDate = c.lastPurchase.getTime();
                    if (purchaseDate === new Date(0).getTime()) return false; // Exclude customers with no delivered purchases
                    return filters.lastPurchaseCondition === 'gte' ? purchaseDate >= filterTimestamp : purchaseDate <= filterTimestamp;
                });
            }
            if (filters.totalOrderValue) {
                const filterValue = Number(filters.totalOrderValue);
                filteredCustomers = filteredCustomers.filter(c => {
                    return filters.totalOrderValueCondition === 'gte' ? c.totalSpent >= filterValue : c.totalSpent <= filterValue;
                });
            }
            if (filters.totalOrdersCount) {
                const filterCount = Number(filters.totalOrdersCount);
                filteredCustomers = filteredCustomers.filter(c => {
                    return filters.totalOrdersCountCondition === 'gte' ? c.orderCount >= filterCount : c.orderCount <= filterCount;
                });
            }

            if (filteredCustomers.length === 0) {
                alert("No customers found matching the specified criteria.");
                return;
            }

            const exportData = filteredCustomers.map(c => ({
                'Name': c.name,
                'Email': c.email,
                'Phone': c.phone,
                'Total Spent (INR)': c.totalSpent.toFixed(2),
                'Total Orders': c.orderCount,
                'Last Purchase Date': c.lastPurchase.toLocaleDateString()
            }));

            const worksheet = utils.json_to_sheet(exportData);
            const workbook = utils.book_new();
            utils.book_append_sheet(workbook, worksheet, 'Customers');
            writeFile(workbook, 'Customers_Export.xlsx');
            setIsExportModalOpen(false);

        } catch (error) {
            console.error("Error exporting customer data:", error);
            alert("Failed to export data. Please try again.");
        }
    };

    const renderContent = () => {
        if (!isClient || loading || dataLoading) {
            return <MarketingPageSkeleton />;
        }
        if (!user) {
            router.push('/dashboard/login');
            return <MarketingPageSkeleton />;
        }
        if (!['team.celvix@gmail.com', 'viewnvibecafe@gmail.com'].includes(user.email || '')) {
            return <AccessDenied />;
        }
        return (
            <main className="p-4 sm:p-6 w-full overflow-x-hidden">
                <div className="max-w-6xl mx-auto w-full">
                    {/* Page Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                        <div className="flex items-center gap-3">
                            <div className="p-3 bg-gray-900 rounded-xl shadow-lg shadow-gray-900/20">
                                <Megaphone className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Marketing</h1>
                                <p className="text-sm text-gray-500">Grow your business with targeted campaigns</p>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <button onClick={handleNavigateToAnalytics} className="flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm">
                                <BarChart3 className="h-4 w-4" />
                                <span className="hidden sm:inline">Analytics</span>
                            </button>
                            <button onClick={() => setIsExportModalOpen(true)} className="flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl bg-gray-900 text-white hover:bg-gray-800 transition-all shadow-lg shadow-gray-900/10 active:scale-95">
                                <Download className="h-4 w-4" />
                                <span>Export DB</span>
                            </button>
                        </div>
                    </div>

                    {/* Hero Banner */}
                    <div className="relative w-full h-48 sm:h-64 rounded-2xl overflow-hidden mb-8 shadow-sm border border-gray-100 group">
                        <Image
                            src="/images/marketing-bg-minimal.webp"
                            alt="Marketing background"
                            layout="fill"
                            objectFit="cover"
                            className="group-hover:scale-105 transition-transform duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-gray-900 via-gray-900/80 to-transparent"></div>
                        <div className="absolute inset-0 flex items-center p-6 sm:p-10">
                            <div>
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="p-2 bg-white/10 backdrop-blur rounded-lg border border-white/10">
                                        <TrendingUp className="h-5 w-5 text-white" />
                                    </div>
                                    <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">Boost Repeat Orders</h2>
                                </div>
                                <p className="text-white/80 text-sm sm:text-lg max-w-lg leading-relaxed">
                                    Engage customers on WhatsApp & Email with exclusive offers, updates, and loyalty rewards to drive sales.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                        <div onClick={handleScrollToGrowthHacks} className="bg-white p-5 rounded-2xl border border-gray-100 cursor-pointer hover:border-amber-200 hover:shadow-lg hover:shadow-amber-900/5 transition-all group">
                            <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                <Lightbulb className="h-6 w-6 text-amber-500" />
                            </div>
                            <h3 className="font-bold text-gray-900 text-sm mb-1">Campaign Ideas</h3>
                            <p className="text-xs text-gray-500 line-clamp-2">Get creative inspiration for your promotions</p>
                        </div>
                        <div onClick={() => setIsExportModalOpen(true)} className="bg-white p-5 rounded-2xl border border-gray-100 cursor-pointer hover:border-red-200 hover:shadow-lg hover:shadow-red-900/5 transition-all group">
                            <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                <Target className="h-6 w-6 text-red-500" />
                            </div>
                            <h3 className="font-bold text-gray-900 text-sm mb-1">Target Audience</h3>
                            <p className="text-xs text-gray-500 line-clamp-2">Segment and export your customer data</p>
                        </div>
                        <div onClick={handleScrollToGrowthHacks} className="bg-white p-5 rounded-2xl border border-gray-100 cursor-pointer hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/5 transition-all group">
                            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                <MessageCircle className="h-6 w-6 text-blue-500" />
                            </div>
                            <h3 className="font-bold text-gray-900 text-sm mb-1">Write Copy</h3>
                            <p className="text-xs text-gray-500 line-clamp-2">Tips for effective promotional messaging</p>
                        </div>
                        <div onClick={handleNavigateToAnalytics} className="bg-white p-5 rounded-2xl border border-gray-100 cursor-pointer hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-900/5 transition-all group">
                            <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                <BarChartHorizontal className="h-6 w-6 text-emerald-500" />
                            </div>
                            <h3 className="font-bold text-gray-900 text-sm mb-1">Track Results</h3>
                            <p className="text-xs text-gray-500 line-clamp-2">View analytics and campaign performance</p>
                        </div>
                    </div>

                    {/* Email & WhatsApp Campaigns */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
                        {/* Email Campaign Card */}
                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col h-full">
                            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                                        <Mail className="h-5 w-5 text-blue-600" />
                                    </div>
                                    <div>
                                        <h2 className="font-bold text-gray-900">Email Campaign</h2>
                                        <p className="text-xs text-gray-500 font-medium">Powered by SendGrid</p>
                                    </div>
                                </div>
                                <button onClick={() => setIsApiModalOpen(true)} className="p-2 text-gray-400 hover:text-gray-900 hover:bg-white rounded-lg transition-all border border-transparent hover:border-gray-200 hover:shadow-sm">
                                    <Settings className="h-5 w-5" />
                                </button>
                            </div>
                            <div className="p-6 space-y-5 flex-grow">
                                <div>
                                    <label className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-2 block">Subject Line</label>
                                    <div className="relative">
                                        <Type className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <input
                                            type="text"
                                            value={subject}
                                            onChange={(e) => setSubject(e.target.value)}
                                            placeholder="e.g. Weekend Special: 20% Off!"
                                            className="w-full border border-gray-200 rounded-xl px-4 py-3 pl-10 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-2 block">Email Body</label>
                                    <textarea
                                        value={body}
                                        onChange={(e) => setBody(e.target.value)}
                                        placeholder="Write your email content here..."
                                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none h-40 resize-none transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-2 block">Recipients (comma separated)</label>
                                    <textarea
                                        value={manualEmails}
                                        onChange={(e) => setManualEmails(e.target.value)}
                                        placeholder="email1@example.com, email2@example.com..."
                                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none h-20 resize-none transition-all"
                                    />
                                </div>
                                {feedbackMessage.text && (
                                    <div className={`text-sm px-4 py-3 rounded-xl border ${feedbackMessage.type === 'error' ? 'bg-red-50 text-red-700 border-red-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'}`}>
                                        {feedbackMessage.text}
                                    </div>
                                )}
                                <div className="mt-auto pt-2">
                                    <button
                                        onClick={handleSendEmail}
                                        disabled={isSending}
                                        className="w-full flex items-center justify-center gap-2 font-bold py-3.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 disabled:opacity-50 active:scale-95"
                                    >
                                        {isSending ? <Loader2 className="animate-spin h-5 w-5" /> : <Send className="h-5 w-5" />}
                                        <span>{isSending ? 'Sending...' : 'Send Campaign'}</span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* WhatsApp Card */}
                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col h-full">
                            <div className="relative h-56 flex-shrink-0">
                                <Image src="/images/whatsapp-marketing.webp" alt="WhatsApp Marketing" layout="fill" objectFit="cover" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"></div>
                                <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between">
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <div className="w-8 h-8 bg-[#25D366] rounded-full flex items-center justify-center shadow-lg">
                                                <WhatsAppIcon className="h-4 w-4 text-white" />
                                            </div>
                                            <span className="text-white font-bold text-lg">WhatsApp Marketing</span>
                                        </div>
                                        <p className="text-white/80 text-xs font-medium">Reach customers instantly on their phones</p>
                                    </div>
                                    <a
                                        href="https://wa.me/7979057085?text=Hi%2C%20I%E2%80%99d%20like%20to%20use%20the%20WhatsApp%20add-on"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-5 py-2.5 bg-white text-gray-900 font-bold text-sm rounded-xl hover:bg-gray-100 transition-colors shadow-lg"
                                    >
                                        Get Add-on
                                    </a>
                                </div>
                            </div>
                            <div className="p-6 flex-grow">
                                <h3 className="font-bold text-gray-900 mb-4">Features Included:</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    {['Unlimited Messaging', 'Message Templates', 'Schedule Campaigns', 'Delivery Reports', 'Batch Sending', 'Quick Replies'].map((feature, i) => (
                                        <div key={i} className="flex items-center gap-2.5">
                                            <div className="w-5 h-5 rounded-full bg-emerald-50 flex items-center justify-center flex-shrink-0">
                                                <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                                            </div>
                                            <span className="text-sm text-gray-600 font-medium">{feature}</span>
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-8 p-4 bg-gray-50 rounded-xl border border-gray-100">
                                    <p className="text-xs text-gray-500 leading-relaxed text-center">
                                        WhatsApp marketing has a <strong>98% open rate</strong> compared to 20% for email. Start engaging your customers where they are most active.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Growth Hacks Section */}
                    <div className="mb-12" ref={growthHacksRef}>
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-amber-50 rounded-xl">
                                    <TrendingUp className="h-6 w-6 text-amber-600" />
                                </div>
                                <h2 className="text-xl font-bold text-gray-900">Digital Growth Hacks</h2>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setGrowthCarouselIndex(prev => Math.max(prev - 1, 0))}
                                    className="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 transition-colors"
                                    disabled={growthCarouselIndex === 0}
                                >
                                    <ChevronLeft className="h-5 w-5" />
                                </button>
                                <button
                                    onClick={() => setGrowthCarouselIndex(prev => Math.min(prev + 1, growthHacks.length - 3))}
                                    className="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 transition-colors"
                                    disabled={growthCarouselIndex >= growthHacks.length - 3}
                                >
                                    <ChevronRight className="h-5 w-5" />
                                </button>
                            </div>
                        </div>
                        <div className="overflow-hidden -mx-2">
                            <div
                                className="flex transition-transform duration-500 ease-out"
                                style={{ transform: `translateX(-${growthCarouselIndex * 33.333}%)` }}
                            >
                                {growthHacks.map((hack, index) => (
                                    <div key={index} className="w-full sm:w-1/2 lg:w-1/3 flex-shrink-0 px-2">
                                        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden h-full group hover:shadow-lg hover:shadow-gray-200/50 transition-all duration-300">
                                            <div className="relative h-56">
                                                <Image src={hack.imageUrl} alt={hack.title} layout="fill" objectFit="cover" className="group-hover:scale-105 transition-transform duration-700" />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                                                <div className="absolute bottom-4 left-4 flex items-center gap-2">
                                                    <span className="px-3 py-1 bg-white/95 backdrop-blur text-gray-900 font-bold text-xs uppercase tracking-wide rounded-full shadow-sm">{hack.offer}</span>
                                                </div>
                                            </div>
                                            <div className="p-5">
                                                <h3 className="font-bold text-gray-900 mb-2 line-clamp-1" title={hack.title}>{hack.title}</h3>
                                                <p className="text-sm text-gray-500 mb-4 line-clamp-2 h-10">{hack.content}</p>
                                                <div className="flex items-start gap-2 pt-4 border-t border-gray-50">
                                                    <Lightbulb className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
                                                    <p className="text-xs text-gray-500 leading-relaxed"><span className="font-bold text-gray-700">Why it works:</span> {hack.why}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Smart Add-ons Section */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-purple-50 rounded-xl">
                                    <Plus className="h-6 w-6 text-purple-600" />
                                </div>
                                <h2 className="text-xl font-bold text-gray-900">Smart Add-Ons</h2>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setAddonCarouselIndex(prev => Math.max(prev - 1, 0))}
                                    className="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 transition-colors"
                                    disabled={addonCarouselIndex === 0}
                                >
                                    <ChevronLeft className="h-5 w-5" />
                                </button>
                                <button
                                    onClick={() => setAddonCarouselIndex(prev => Math.min(prev + 1, smartAddons.length - 3))}
                                    className="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 transition-colors"
                                    disabled={addonCarouselIndex >= smartAddons.length - 3}
                                >
                                    <ChevronRight className="h-5 w-5" />
                                </button>
                            </div>
                        </div>
                        <div className="overflow-hidden -mx-2">
                            <div
                                className="flex transition-transform duration-500 ease-out"
                                style={{ transform: `translateX(-${addonCarouselIndex * 33.333}%)` }}
                            >
                                {smartAddons.map((addon, index) => (
                                    <div key={index} className="w-full sm:w-1/2 lg:w-1/3 flex-shrink-0 px-2">
                                        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden h-full group hover:shadow-lg hover:shadow-gray-200/50 transition-all duration-300">
                                            <div className="relative h-52">
                                                <Image src={addon.imageUrl} alt={addon.title} layout="fill" objectFit="cover" className="group-hover:scale-105 transition-transform duration-700" />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                                                <a
                                                    href={`https://wa.me/917979057085?text=${encodeURIComponent(addon.whatsappMessage)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="absolute bottom-4 right-4 px-3.5 py-1.5 bg-white text-gray-900 font-bold text-xs rounded-lg hover:bg-gray-100 transition-colors flex items-center gap-1.5 shadow-lg opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0 duration-300"
                                                >
                                                    <Plus className="h-3.5 w-3.5" /> Get Add-on
                                                </a>
                                            </div>
                                            <div className="p-5">
                                                <div className="flex items-center gap-3 mb-3">
                                                    <div className="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center text-gray-700 shadow-sm border border-gray-100">
                                                        {addon.icon}
                                                    </div>
                                                    <h3 className="font-bold text-gray-900 line-clamp-1">{addon.title}</h3>
                                                </div>
                                                <p className="text-sm text-gray-500 line-clamp-2 leading-relaxed">{addon.description}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            <ConfirmationModal
                isOpen={isConfirmationModalOpen}
                onClose={() => setIsConfirmationModalOpen(false)}
                title={confirmationModalProps.title}
                message={confirmationModalProps.message}
                onConfirm={confirmationModalProps.onConfirm}
            />
            <ApiSettingsModal
                isOpen={isApiModalOpen}
                onClose={() => setIsApiModalOpen(false)}
                apiKey={sendgridApiKey}
                setApiKey={setSendgridApiKey}
                onSave={handleSaveApiKey}
                isSaving={isSavingApiKey}
            />
            <CustomerExportModal
                isOpen={isExportModalOpen}
                onClose={() => setIsExportModalOpen(false)}
                onExport={handleExportCustomers}
            />

            {renderContent()}
        </div>
    );
};

export default MarketingPage;
