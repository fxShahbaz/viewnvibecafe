
'use client';



import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LogOut, BarChart3, TrendingUp, Package, IndianRupee, Clock, Users, RefreshCw, ShieldAlert, BarChart, LineChart, PieChart, Info, UserPlus, Trophy, Repeat, Map as MapIcon, Users2, Loader2, XCircle } from 'lucide-react';
import Image from 'next/image';
import { supabase, Timestamp, toTimestamp, signOut } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { ComposedChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid, Line, Sector, AreaChart, Area, BarChart as RechartsBarChart } from 'recharts';
import { AnalyticsPageSkeleton } from '@/components/skeletons/AnalyticsPageSkeleton';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import nextDynamic from 'next/dynamic';

const MapContainer = nextDynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = nextDynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = nextDynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });
const Popup = nextDynamic(() => import('react-leaflet').then(mod => mod.Popup), { ssr: false });

interface OrderData {
    docId: string;
    id: string;
    order_id: string;
    customer: { name: string; phone: string; };
    items: string;
    total: number;
    status: string;
    created_at: string;
    address: string;
    cart?: { name: string; quantity: number; price: number; }[];
    type: 'Delivery' | 'Take-away';
    location?: { latitude: number; longitude: number };
}


const CustomTooltip = ({ active, payload, label }: { active?: any, payload?: any, label?: any }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-white/95 backdrop-blur-sm p-4 border border-gray-100 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 min-w-[200px]">
                <p className="font-bold text-gray-900 mb-2 border-b pb-2 border-gray-100">{label}</p>
                <div className="space-y-1.5">
                    {payload.map((entry: any, index: number) => (
                        <div key={index} className="flex items-center justify-between text-sm gap-4">
                            <span className="flex items-center gap-2 text-gray-500">
                                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></span>
                                {entry.name}:
                            </span>
                            <span className="font-semibold font-mono text-gray-900">
                                {entry.name.includes('Sales') || entry.name.includes('Value') ? '₹' : ''}
                                {entry.value.toLocaleString()}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        );
    }
    return null;
};

const AccessDenied = () => (
    <div className="flex flex-col items-center justify-center min-h-[50vh] bg-gray-50 text-center p-4">
        <ShieldAlert className="h-16 w-16 text-red-500 mb-4" />
        <h1 className="text-2xl font-bold text-gray-800">Access Denied</h1>
        <p className="text-muted-foreground mt-2">You do not have permission to view this page.</p>
        <p className="text-xs text-muted-foreground mt-1">Please contact the administrator if you believe this is an error.</p>
    </div>
);

const NoDataAvailable = ({ message = "No data available for this view." }) => (
    <div className="flex items-center justify-center h-full bg-gray-50 rounded-lg border">
        <div className="text-center p-4 text-sm text-muted-foreground">
            <Info className="mx-auto h-6 w-6 mb-2" />
            <p>{message}</p>
        </div>
    </div>
);

const HorizontalBarList = ({ data, dataKey, nameKey, title, unit, barColor = 'bg-senoa-green' }) => (
    <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:border-senoa-accent transition-colors h-[380px]">
        <h3 className="font-bold text-base text-gray-900 mb-4 flex items-center gap-2">
            <span className="w-1 h-5 bg-senoa-accent rounded-full"></span>
            {title}
        </h3>
        {data && data.length > 0 ? (
            <div className="space-y-4 h-[290px] overflow-y-auto pr-2 custom-scrollbar">
                {data.map((item, index) => (
                    <div key={index} className="space-y-1.5">
                        <div className="flex justify-between text-xs font-medium">
                            <span className="text-gray-600 truncate max-w-[70%]">{item[nameKey]}</span>
                            <span className="text-gray-900">{unit === 'currency' ? '₹' : ''}{item[dataKey].toLocaleString()}</span>
                        </div>
                        <div className="w-full bg-gray-50 rounded-full h-2 overflow-hidden">
                            <div
                                className={`${barColor} h-full rounded-full`}
                                style={{ width: `${(item[dataKey] / data[0][dataKey]) * 100}%` }}
                            ></div>
                        </div>
                    </div>
                ))}
            </div>
        ) : (
            <NoDataAvailable />
        )}
    </div>
);

const SalesByProductChart = ({ data, title }) => {
    const COLORS = [
        '#3A2E2A', '#C17E5C', '#D6B399', '#4A4A4A', '#8B5E3C', // Senoa Brand Colors
        '#6B7280', '#9CA3AF', '#F3F4F6', '#1F2937', '#92400E'
    ];

    if (!data || data.length === 0) {
        return (
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 h-[450px]">
                <h3 className="font-bold text-lg text-gray-900 mb-6 flex items-center gap-2">
                    <span className="w-1 h-6 bg-senoa-accent rounded-full"></span>
                    {title}
                </h3>
                <NoDataAvailable />
            </div>
        );
    }

    const totalSales = data.reduce((sum, item) => sum + item.sales, 0);
    const topItems = data.slice(0, 5);
    const otherItemsCount = data.length - topItems.length;

    return (
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:border-senoa-accent transition-colors h-[380px] flex flex-col">
            <h3 className="font-bold text-base text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-1 h-5 bg-senoa-accent rounded-full"></span>
                {title}
            </h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 flex-grow content-start">
                {topItems.map((item, index) => (
                    <div key={item.name} className="flex flex-col">
                        <p className="font-bold text-lg text-gray-900">₹{item.sales.toLocaleString()}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                            <span className="text-gray-500 truncate text-[10px] uppercase tracking-wider">{item.name}</span>
                        </div>
                    </div>
                ))}
                {otherItemsCount > 0 && (
                    <div className="flex flex-col justify-center">
                        <p className="font-bold text-lg text-gray-400">+{otherItemsCount}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="w-2 h-2 rounded-full bg-gray-200 flex-shrink-0"></span>
                            <span className="text-gray-400 text-[10px] uppercase tracking-wider">Others</span>
                        </div>
                    </div>
                )}
            </div>
            <div className="flex w-full h-3 rounded-full overflow-hidden mt-4 bg-gray-50">
                {data.map((item, index) => (
                    <div
                        key={item.name}
                        className="h-full hover:brightness-110"
                        style={{
                            width: `${(item.sales / totalSales) * 100}%`,
                            backgroundColor: COLORS[index % COLORS.length],
                        }}
                        title={`${item.name}: ₹${item.sales.toLocaleString()}`}
                    ></div>
                ))}
            </div>
        </div>
    );
};


const AnalyticsPage = () => {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const [dataLoading, setDataLoading] = useState(true);
    const [allOrders, setAllOrders] = useState<OrderData[]>([]);
    const [selectedRange, setSelectedRange] = useState('This Month');

    const [filteredOrders, setFilteredOrders] = useState<OrderData[]>([]);
    const [historicalCustomerData, setHistoricalCustomerData] = useState(new Set());
    const [metrics, setMetrics] = useState({ totalSales: 0, totalOrders: 0, avgOrderValue: 0, newCustomers: 0, newCustomerSales: { count: 0, total: 0 }, repeatedCustomerSales: { count: 0, total: 0 }, canceledOrders: { count: 0, total: 0, percentage: 0 } });

    const [salesOverTimeData, setSalesOverTimeData] = useState([]);
    const [salesByHourData, setSalesByHourData] = useState([]);
    const [popularItemsData, setPopularItemsData] = useState([]);
    const [salesByProductData, setSalesByProductData] = useState([]);
    const [topCustomersByValue, setTopCustomersByValue] = useState([]);
    const [topCustomersByOrders, setTopCustomersByOrders] = useState([]);
    const [customerTrendsData, setCustomerTrendsData] = useState([]);


    // State for map icon
    const [L, setL] = useState(null);

    useEffect(() => {
        // Dynamically import leaflet on the client side
        import('leaflet').then(leaflet => {
            setL(leaflet);
        });
    }, []);

    const mapIcon = useMemo(() => {
        if (!L) return null;
        return new L.Icon({
            iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
            iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });
    }, [L]);

    useEffect(() => {
        let isMounted = true;

        // Safety timeout to prevent infinite loading
        const safetyTimeout = setTimeout(() => {
            if (isMounted) setDataLoading(false);
        }, 10000); // 10 seconds timeout

        if (!authLoading && !user) {
            router.push('/dashboard/login');
        } else if (user) {
            const fetchOrders = async () => {
                try {
                    const { data, error } = await supabase
                        .from('orders')
                        .select('*')
                        .order('created_at', { ascending: false });

                    if (!error && data && isMounted) {
                        const mappedOrders = data.map(order => ({
                            ...order,
                            docId: order.id,
                            id: order.order_id,
                        }));
                        setAllOrders(mappedOrders as any);
                    }
                } catch (err) {
                    console.error("Failed to fetch orders:", err);
                } finally {
                    if (isMounted) setDataLoading(false);
                }
            };

            fetchOrders();

            // Subscribe to real-time changes
            const ordersChannel = supabase
                .channel('analytics-orders')
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'orders' },
                    () => fetchOrders()
                )
                .subscribe();

            return () => {
                isMounted = false;
                clearTimeout(safetyTimeout);
                supabase.removeChannel(ordersChannel);
            };
        }

        return () => {
            isMounted = false;
            clearTimeout(safetyTimeout);
        };
    }, [user, authLoading, router]);

    const handleLogout = async () => {
        await signOut();
        router.push('/dashboard/login');
    };

    // Helper function to get date from order
    const getOrderDate = (order: OrderData) => {
        return new Date(order.created_at);
    };

    // Helper function to get milliseconds from order
    const getOrderMillis = (order: OrderData) => {
        return new Date(order.created_at).getTime();
    };

    useEffect(() => {
        if (!allOrders.length) return;

        const now = new Date();
        const historicalCustomers = new Set<string>();

        const filtered = allOrders.filter(order => {
            if (!order.created_at || !order.customer?.phone) return false;
            const orderDate = getOrderDate(order);
            if (isNaN(orderDate.getTime())) return false;

            let isInRange = false;

            switch (selectedRange) {
                case 'Today': isInRange = orderDate.toDateString() === now.toDateString(); break;
                case 'Yesterday': {
                    const yesterday = new Date(now);
                    yesterday.setDate(now.getDate() - 1);
                    isInRange = orderDate.toDateString() === yesterday.toDateString();
                    break;
                }
                case 'Last 7 Days': {
                    const sevenDaysAgo = new Date();
                    sevenDaysAgo.setDate(now.getDate() - 7);
                    isInRange = orderDate >= sevenDaysAgo;
                    break;
                }
                case 'This Month': isInRange = orderDate.getFullYear() === now.getFullYear() && orderDate.getMonth() === now.getMonth(); break;
                case 'Last 30 Days': {
                    const thirtyDaysAgo = new Date();
                    thirtyDaysAgo.setDate(now.getDate() - 30);
                    isInRange = orderDate >= thirtyDaysAgo;
                    break;
                }
                case 'This Year': isInRange = orderDate.getFullYear() === now.getFullYear(); break;
                case 'All Time': isInRange = true; break;
                default: isInRange = true;
            }

            if (!isInRange) {
                historicalCustomers.add(order.customer.phone);
            }

            return isInRange;
        });

        setFilteredOrders(filtered);
        setHistoricalCustomerData(historicalCustomers);
    }, [allOrders, selectedRange]);

    useEffect(() => {
        if (!filteredOrders) return;

        const deliveredOrders = filteredOrders.filter(o => o.status === 'Delivered');
        const totalSales = deliveredOrders.reduce((sum, o) => sum + o.total, 0);
        const totalOrders = deliveredOrders.length;
        const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;

        const newCustomerSales = { total: 0, count: 0 };
        const repeatedCustomerSales = { total: 0, count: 0 };
        const canceledOrders = { total: 0, count: 0, percentage: 0 };

        const customersInPeriod = new Map<string, 'new' | 'repeat'>();

        deliveredOrders.forEach(o => {
            const phone = o.customer.phone;
            if (!customersInPeriod.has(phone)) {
                if (historicalCustomerData.has(phone)) {
                    customersInPeriod.set(phone, 'repeat');
                } else {
                    customersInPeriod.set(phone, 'new');
                }
            }
        });

        deliveredOrders.forEach(o => {
            const phone = o.customer.phone;
            const customerType = customersInPeriod.get(phone);

            if (customerType === 'new') {
                newCustomerSales.total += o.total;
            } else if (customerType === 'repeat') {
                repeatedCustomerSales.total += o.total;
            }
        });

        filteredOrders.forEach(o => {
            if (o.status === 'Declined') {
                canceledOrders.count += 1;
                canceledOrders.total += o.total;
            }
        });

        if (filteredOrders.length > 0) {
            canceledOrders.percentage = (canceledOrders.count / filteredOrders.length) * 100;
        }

        customersInPeriod.forEach((type) => {
            if (type === 'new') {
                newCustomerSales.count++;
            } else if (type === 'repeat') {
                repeatedCustomerSales.count++;
            }
        });

        setMetrics({
            totalSales,
            totalOrders,
            avgOrderValue,
            newCustomers: newCustomerSales.count,
            newCustomerSales,
            repeatedCustomerSales,
            canceledOrders
        });

        // Sales over time
        const salesMap = new Map<string, { sales: number; orders: number }>();
        deliveredOrders.forEach(order => {
            const date = getOrderDate(order);
            let key;
            if (['Today', 'Yesterday', 'Last 7 Days', 'Last 30 Days'].includes(selectedRange)) {
                key = date.toLocaleDateString('en-CA');
            } else if (['This Month', 'This Year', 'All Time'].includes(selectedRange)) {
                key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            } else {
                key = date.toLocaleDateString('en-CA');
            }
            if (!salesMap.has(key)) salesMap.set(key, { sales: 0, orders: 0 });
            const current = salesMap.get(key);
            current.sales += order.total;
            current.orders += 1;
        });
        const sortedSalesData = Array.from(salesMap.entries())
            .map(([date, data]) => ({ date, ...data }))
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        setSalesOverTimeData(sortedSalesData.map(d => ({
            ...d,
            date: new Date(d.date).toLocaleDateString('en-GB', { month: 'short', day: 'numeric' })
        })));

        // Sales by hour
        const hourlySales = new Array(24).fill(0).map((_, i) => ({ hour: i, sales: 0 }));
        deliveredOrders.forEach(order => {
            const hour = getOrderDate(order).getHours();
            hourlySales[hour].sales += order.total;
        });
        setSalesByHourData(hourlySales
            .map(d => ({ ...d, hour: `${d.hour % 12 === 0 ? 12 : d.hour % 12}${d.hour < 12 ? 'am' : 'pm'}` }))
            .filter(d => d.sales > 0));

        // Popular Items
        const itemCounts = new Map<string, number>();
        filteredOrders.forEach(order => {
            if (order.cart) {
                order.cart.forEach(item => {
                    const name = item.name.replace(/\s*\([^)]*\)$/, '');
                    itemCounts.set(name, (itemCounts.get(name) || 0) + item.quantity);
                });
            }
        });
        setPopularItemsData(Array.from(itemCounts.entries())
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 10));

        // Sales by product
        const itemSales = new Map<string, number>();
        deliveredOrders.forEach(order => {
            if (order.cart) {
                order.cart.forEach(item => {
                    const name = item.name.replace(/\s*\([^)]*\)$/, '');
                    itemSales.set(name, (itemSales.get(name) || 0) + (item.price * item.quantity));
                });
            }
        });
        setSalesByProductData(Array.from(itemSales.entries())
            .map(([name, sales]) => ({ name, sales }))
            .sort((a, b) => b.sales - a.sales)
            .slice(0, 10));

        // Top customers by value
        const customerSpending = new Map<string, { name: string; total: number }>();
        deliveredOrders.forEach(order => {
            const phone = order.customer.phone;
            if (!customerSpending.has(phone)) customerSpending.set(phone, { name: order.customer.name, total: 0 });
            customerSpending.get(phone).total += order.total;
        });
        setTopCustomersByValue(Array.from(customerSpending.values())
            .sort((a, b) => b.total - a.total)
            .slice(0, 10));

        // Top customers by orders
        const customerOrders = new Map<string, { name: string; count: number }>();
        deliveredOrders.forEach(order => {
            const phone = order.customer.phone;
            if (!customerOrders.has(phone)) customerOrders.set(phone, { name: order.customer.name, count: 0 });
            customerOrders.get(phone).count += 1;
        });
        setTopCustomersByOrders(Array.from(customerOrders.values())
            .sort((a, b) => b.count - a.count)
            .slice(0, 10));

        // Customer Trends
        const trendsMap = new Map<string, { firstTime: Set<string>, recurring: Set<string> }>();
        const customersSeenInPeriod = new Set<string>();
        const sortedOrders = [...filteredOrders].sort((a, b) => getOrderMillis(a) - getOrderMillis(b));
        sortedOrders.forEach(order => {
            const date = getOrderDate(order);
            const phone = order.customer.phone;
            let key;
            if (['Today', 'Yesterday', 'Last 7 Days', 'Last 30 Days'].includes(selectedRange)) {
                key = date.toLocaleDateString('en-CA');
            } else {
                key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            }
            if (!trendsMap.has(key)) trendsMap.set(key, { firstTime: new Set(), recurring: new Set() });
            if (!customersSeenInPeriod.has(phone)) {
                if (historicalCustomerData.has(phone)) {
                    trendsMap.get(key).recurring.add(phone);
                } else {
                    trendsMap.get(key).firstTime.add(phone);
                }
                customersSeenInPeriod.add(phone);
            } else {
                trendsMap.get(key).recurring.add(phone);
            }
        });
        setCustomerTrendsData(Array.from(trendsMap.entries()).map(([date, data]) => ({
            date: new Date(date).toLocaleDateString('en-GB', { month: 'short', day: 'numeric' }),
            'First time': data.firstTime.size,
            'Recurring': data.recurring.size,
        })).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));

    }, [filteredOrders, historicalCustomerData, selectedRange]);


    const customerLocations = useMemo(() => {
        return filteredOrders
            .filter(order => order.location && order.location.latitude && order.location.longitude)
            .map(order => ({
                lat: order.location.latitude,
                lng: order.location.longitude,
                customer: order.customer.name,
                orderId: order.id,
            }));
    }, [filteredOrders]);

    const renderContent = () => {
        return (
            <main className="container mx-auto p-4 sm:p-6 lg:p-8 max-w-[1600px] pb-24">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-senoa-green tracking-tight">Analytics Dashboard</h1>
                        <p className="text-gray-500 mt-1">Track your restaurant&apos;s performance and growth.</p>
                    </div>

                    <div className="relative">
                        <select
                            value={selectedRange}
                            onChange={(e) => setSelectedRange(e.target.value)}
                            className="appearance-none bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-xl px-4 py-3 pr-10 hover:border-senoa-accent focus:ring-4 focus:ring-senoa-accent/10 focus:border-senoa-accent outline-none shadow-sm transition-all cursor-pointer min-w-[180px]"
                        >
                            {['Today', 'Yesterday', 'Last 7 Days', 'This Month', 'Last 30 Days', 'This Year', 'All Time'].map(opt => (
                                <option key={opt}>{opt}</option>
                            ))}
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                            <Clock className="h-4 w-4 text-gray-400" />
                        </div>
                    </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    {[
                        { title: 'Total Sales', value: metrics.totalSales, icon: IndianRupee, prefix: '₹', color: 'text-senoa-accent', bgColor: 'bg-senoa-accent/10' },
                        { title: 'Total Orders', value: metrics.totalOrders, icon: Package, prefix: '', color: 'text-blue-600', bgColor: 'bg-blue-50' },
                        { title: 'Avg. Order Value', value: metrics.avgOrderValue, icon: TrendingUp, prefix: '₹', color: 'text-emerald-600', bgColor: 'bg-emerald-50' },
                        { title: 'New Customers', value: metrics.newCustomers, icon: UserPlus, prefix: '', color: 'text-purple-600', bgColor: 'bg-purple-50' },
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

                {/* Charts Section 1 */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                    {/* Customer Trends */}
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:border-senoa-accent transition-colors h-[380px]">
                        <h3 className="font-bold text-base text-gray-900 mb-4 flex items-center gap-2">
                            <span className="w-1 h-5 bg-senoa-accent rounded-full"></span>
                            Customer Growth
                        </h3>
                        <ResponsiveContainer width="100%" height={290}>
                            {customerTrendsData && customerTrendsData.length > 0 ? (
                                <AreaChart data={customerTrendsData}>
                                    <defs>
                                        <linearGradient id="colorFirst" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#C17E5C" stopOpacity={0.2} />
                                            <stop offset="95%" stopColor="#C17E5C" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="colorRecur" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3A2E2A" stopOpacity={0.2} />
                                            <stop offset="95%" stopColor="#3A2E2A" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#f0f0f0" />
                                    <XAxis dataKey="date" fontSize={10} tickLine={false} axisLine={false} tick={{ fill: '#9CA3AF' }} dy={10} />
                                    <YAxis fontSize={10} tickLine={false} axisLine={false} tick={{ fill: '#9CA3AF' }} />
                                    <Tooltip content={CustomTooltip} />
                                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '10px', fontSize: '12px' }} />
                                    <Area type="monotone" dataKey="First time" stroke="#C17E5C" strokeWidth={2} fillOpacity={1} fill="url(#colorFirst)" />
                                    <Area type="monotone" dataKey="Recurring" stroke="#3A2E2A" strokeWidth={2} fillOpacity={1} fill="url(#colorRecur)" />
                                </AreaChart>
                            ) : <NoDataAvailable />}
                        </ResponsiveContainer>
                    </div>

                    {/* Sales Over Time */}
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:border-senoa-accent transition-colors h-[380px]">
                        <h3 className="font-bold text-base text-gray-900 mb-4 flex items-center gap-2">
                            <span className="w-1 h-5 bg-senoa-accent rounded-full"></span>
                            Revenue Trends
                        </h3>
                        <ResponsiveContainer width="100%" height={290}>
                            {salesOverTimeData && salesOverTimeData.length > 0 ? (
                                <ComposedChart data={salesOverTimeData}>
                                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#f0f0f0" />
                                    <XAxis dataKey="date" fontSize={10} tickLine={false} axisLine={false} tick={{ fill: '#9CA3AF' }} dy={10} />
                                    <YAxis yAxisId="left" fontSize={10} tickLine={false} axisLine={false} tick={{ fill: '#9CA3AF' }} />
                                    <YAxis yAxisId="right" orientation="right" hide />
                                    <Tooltip content={CustomTooltip} />
                                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '10px', fontSize: '12px' }} />
                                    <Bar yAxisId="left" dataKey="sales" name="Sales (₹)" fill="#3A2E2A" radius={[4, 4, 0, 0]} barSize={16} />
                                    <Line yAxisId="right" type="monotone" dataKey="orders" name="Orders" stroke="#C17E5C" strokeWidth={2} dot={{ r: 3, fill: '#C17E5C', strokeWidth: 2, stroke: '#fff' }} />
                                </ComposedChart>
                            ) : <NoDataAvailable />}
                        </ResponsiveContainer>
                    </div>

                    {/* Quick Stats Column */}
                    <div className="space-y-4">
                        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:border-senoa-accent transition-colors flex items-center justify-between">
                            <div>
                                <p className="text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">New Revenue</p>
                                <h3 className="text-xl font-bold text-gray-900">₹{metrics.newCustomerSales.total.toLocaleString()}</h3>
                                <p className="text-[10px] text-senoa-accent font-medium mt-0.5">{metrics.newCustomerSales.count} Orders</p>
                            </div>
                            <div className="p-3 bg-senoa-accent/10 rounded-xl text-senoa-accent">
                                <UserPlus className="h-5 w-5" />
                            </div>
                        </div>

                        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:border-senoa-accent transition-colors flex items-center justify-between">
                            <div>
                                <p className="text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">Repeat Revenue</p>
                                <h3 className="text-xl font-bold text-gray-900">₹{metrics.repeatedCustomerSales.total.toLocaleString()}</h3>
                                <p className="text-[10px] text-senoa-green font-medium mt-0.5">{metrics.repeatedCustomerSales.count} Orders</p>
                            </div>
                            <div className="p-3 bg-senoa-green/10 rounded-xl text-senoa-green">
                                <Users2 className="h-5 w-5" />
                            </div>
                        </div>

                        <div className="bg-red-50 p-5 rounded-2xl border border-red-100 hover:border-red-300 transition-colors flex items-center justify-between">
                            <div>
                                <p className="text-xs font-semibold text-red-600 mb-1 uppercase tracking-wide">Canceled</p>
                                <h3 className="text-xl font-bold text-red-700">{metrics.canceledOrders.count}</h3>
                                <p className="text-[10px] text-red-500 mt-0.5">Lost: ₹{metrics.canceledOrders.total.toLocaleString()}</p>
                            </div>
                            <div className="p-3 bg-white rounded-xl text-red-500 shadow-sm">
                                <XCircle className="h-5 w-5" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Charts Section 2 */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
                    <HorizontalBarList
                        data={popularItemsData}
                        dataKey="count"
                        nameKey="name"
                        title="Most Popular Items"
                        unit="count"
                        barColor="bg-senoa-accent"
                    />
                    <HorizontalBarList
                        data={topCustomersByValue}
                        dataKey="total"
                        nameKey="name"
                        title="Top Spenders"
                        unit="currency"
                        barColor="bg-senoa-green"
                    />
                    <HorizontalBarList
                        data={topCustomersByOrders}
                        dataKey="count"
                        nameKey="name"
                        title="Loyal Customers"
                        unit="count"
                        barColor="bg-emerald-500"
                    />
                </div>

                {/* Charts Section 3 */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:border-senoa-accent transition-colors h-[380px]">
                        <h3 className="font-bold text-base text-gray-900 mb-4 flex items-center gap-2">
                            <span className="w-1 h-5 bg-senoa-accent rounded-full"></span>
                            Peak Hours
                        </h3>
                        <ResponsiveContainer width="100%" height={290}>
                            {salesByHourData && salesByHourData.length > 0 ? (
                                <RechartsBarChart data={salesByHourData}>
                                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#f0f0f0" />
                                    <XAxis dataKey="hour" fontSize={10} tickLine={false} axisLine={false} tick={{ fill: '#9CA3AF' }} dy={10} />
                                    <YAxis fontSize={10} tickLine={false} axisLine={false} tick={{ fill: '#9CA3AF' }} />
                                    <Tooltip content={CustomTooltip} />
                                    <Bar dataKey="sales" name="Sales (₹)" fill="#D6B399" radius={[4, 4, 0, 0]} />
                                </RechartsBarChart>
                            ) : (
                                <NoDataAvailable />
                            )}
                        </ResponsiveContainer>
                    </div>
                    <SalesByProductChart
                        data={salesByProductData}
                        title="Top Selling Items"
                    />
                </div>

                {/* Map Section */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:border-senoa-accent transition-colors h-[420px] overflow-hidden">
                    <h3 className="font-bold text-base text-gray-900 mb-4 flex items-center gap-2">
                        <span className="w-1 h-5 bg-senoa-accent rounded-full"></span>
                        Customer Locations
                    </h3>
                    <div className="h-[340px] w-full rounded-xl overflow-hidden border border-gray-100">
                        {customerLocations.length > 0 && mapIcon ? (
                            <MapContainer center={[32.2426, 76.3213]} zoom={11} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
                                <TileLayer
                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                />
                                {customerLocations.map((loc, index) => (
                                    <Marker key={index} position={[loc.lat, loc.lng]} icon={mapIcon}>
                                        <Popup>
                                            <div className="font-sans text-sm">
                                                <b className="text-senoa-green text-base block mb-1">{loc.customer}</b>
                                                <span className="text-gray-500">Order #{loc.orderId}</span>
                                            </div>
                                        </Popup>
                                    </Marker>
                                ))}
                            </MapContainer>
                        ) : (
                            <NoDataAvailable message="No location data available for the selected period." />
                        )}
                    </div>
                </div>
            </main >
        );
    };

    return (
        <div className="min-h-screen bg-gray-50">
            {renderContent()}
        </div>
    );
};

export default AnalyticsPage;
