'use client';



import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LogOut, User, Phone, ShoppingCart, IndianRupee, MapPin, Download, Search, ClipboardList, CheckCircle, XCircle, Trash2, Shield, Loader2, ShieldAlert, Package, Calendar, Settings, ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import { utils, writeFile } from 'xlsx';
import { supabase, signOut } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { DatabasePageSkeleton } from '@/components/skeletons/DatabasePageSkeleton';
import nextDynamic from 'next/dynamic';

const ConfirmationModal = nextDynamic(() => import('@/components/ConfirmationModal').then(mod => mod.ConfirmationModal));
const CustomerExportModal = nextDynamic(() => import('@/components/CustomerExportModal').then(mod => mod.CustomerExportModal));


interface CustomerData {
    name: string;
    phone: string;
    address: string;
    totalOrders: number;
    totalSpent: number;
    email: string;
    lastPurchase: Date;
}

interface OrderData {
    id: string;
    docId: string;
    order_id: string;
    customer: { name: string; phone: string; email?: string; };
    items: string;
    total: number;
    status: string;
    created_at: string;
    address: string;
}

const PasskeyModal = ({ isOpen, onClose, onConfirm, title, message }) => {
    const [passkey, setPasskey] = useState('');
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            setPasskey('');
            setIsDeleting(false);
            setError('');
        }
    }, [isOpen]);

    const handleConfirm = async () => {
        setIsDeleting(true);
        setError('');
        const success = await onConfirm(passkey);
        if (!success) {
            setError('Incorrect passkey. Data was not deleted.');
        }
        setIsDeleting(false);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-gray-100">
                <div className="p-5 border-b border-gray-100 flex justify-between items-center">
                    <h2 className="text-lg font-bold text-gray-900">{title}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors"><XCircle size={24} /></button>
                </div>
                <div className="p-6 space-y-4">
                    <p className="text-sm text-gray-600 leading-relaxed">{message}</p>
                    <div className="relative">
                        <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                            type="password"
                            value={passkey}
                            onChange={(e) => setPasskey(e.target.value)}
                            placeholder="Enter passkey"
                            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 pl-10 text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
                        />
                    </div>
                    {error && <p className="text-red-500 text-xs text-center font-medium bg-red-50 py-1 rounded-lg">{error}</p>}
                </div>
                <div className="p-5 flex justify-end space-x-3 bg-gray-50/50 rounded-b-2xl border-t border-gray-100">
                    <button onClick={onClose} disabled={isDeleting} className="px-4 py-2 text-sm font-semibold rounded-xl border border-gray-200 hover:bg-gray-100 transition-colors disabled:opacity-50">Cancel</button>
                    <button onClick={handleConfirm} disabled={isDeleting} className="px-4 py-2 text-sm font-semibold rounded-xl bg-red-600 text-white hover:bg-red-700 flex items-center justify-center w-28 transition-colors shadow-lg shadow-red-600/20 disabled:opacity-50">
                        {isDeleting ? <Loader2 className="animate-spin h-5 w-5" /> : 'Confirm'}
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


const DatabasePage = () => {
    const router = useRouter();
    const { user, loading } = useAuth();
    const [dataLoading, setDataLoading] = useState(true);
    const [customerData, setCustomerData] = useState<CustomerData[]>([]);
    const [allOrders, setAllOrders] = useState<OrderData[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState<'customers' | 'orders'>('customers');
    const [isPasskeyModalOpen, setIsPasskeyModalOpen] = useState(false);
    const [deleteAction, setDeleteAction] = useState<'orders' | 'customers' | null>(null);
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const entriesPerPage = 20;

    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, searchQuery]);

    useEffect(() => {
        if (!loading && !user) {
            router.push('/dashboard/login');
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (!loading && user) {
            const fetchOrders = async () => {
                const { data, error } = await supabase
                    .from('orders')
                    .select('*')
                    .order('created_at', { ascending: false });

                if (!error && data) {
                    const fetchedOrders = data.map(doc => ({
                        ...doc,
                        docId: doc.id,
                        id: doc.order_id
                    })) as OrderData[];
                    setAllOrders(fetchedOrders);

                    const customers: Record<string, CustomerData> = {};

                    fetchedOrders.forEach(order => {
                        if (order.customer && order.customer.name && order.customer.phone) {
                            const customerId = order.customer.phone;
                            if (!customers[customerId]) {
                                customers[customerId] = {
                                    name: order.customer.name,
                                    phone: order.customer.phone,
                                    address: order.address || 'N/A',
                                    totalOrders: 0,
                                    totalSpent: 0,
                                    email: order.customer.email || 'N/A',
                                    lastPurchase: new Date(0),
                                };
                            }

                            if (order.status === 'Delivered') {
                                customers[customerId].totalOrders += 1;
                                customers[customerId].totalSpent += order.total;
                                const orderDate = new Date(order.created_at);
                                if (orderDate.getTime() > customers[customerId].lastPurchase.getTime()) {
                                    customers[customerId].lastPurchase = orderDate;
                                }
                            }

                            if (order.address && order.address !== 'Take-away' && customers[customerId].address === 'N/A') {
                                customers[customerId].address = order.address;
                            }
                        }
                    });

                    const customerArray = Object.values(customers).sort((a, b) => b.totalSpent - a.totalSpent);
                    setCustomerData(customerArray);
                }
                setDataLoading(false);
            };

            fetchOrders();

            // Subscribe to real-time changes
            const ordersChannel = supabase
                .channel('database-orders')
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'orders' },
                    () => fetchOrders()
                )
                .subscribe();

            return () => {
                supabase.removeChannel(ordersChannel);
            };
        }
    }, [user, loading]);

    const filteredCustomerData = useMemo(() => {
        return customerData.filter(customer =>
            customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            customer.phone.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [customerData, searchQuery]);

    const filteredOrders = useMemo(() => {
        return allOrders.filter(order =>
            order.id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            order.customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            order.customer.phone.toLowerCase().includes(searchQuery.toLowerCase()) ||
            order.items.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [allOrders, searchQuery]);

    const currentData = activeTab === 'customers' ? filteredCustomerData : filteredOrders;
    const totalEntries = currentData.length;
    const totalPages = Math.ceil(totalEntries / entriesPerPage);
    const startIndex = (currentPage - 1) * entriesPerPage;
    const paginatedCustomers = activeTab === 'customers' ? filteredCustomerData.slice(startIndex, startIndex + entriesPerPage) : [];
    const paginatedOrders = activeTab === 'orders' ? filteredOrders.slice(startIndex, startIndex + entriesPerPage) : [];

    const handleExportCustomers = (filters) => {
        let filteredForExport = customerData;

        if (filters.lastPurchaseDate) {
            const filterDate = new Date(filters.lastPurchaseDate);
            if (filters.lastPurchaseCondition === 'lte') {
                filterDate.setHours(23, 59, 59, 999);
            } else {
                filterDate.setHours(0, 0, 0, 0);
            }
            const filterTimestamp = filterDate.getTime();

            filteredForExport = filteredForExport.filter(c => {
                const purchaseDate = c.lastPurchase.getTime();
                if (purchaseDate === new Date(0).getTime()) return false;
                return filters.lastPurchaseCondition === 'gte' ? purchaseDate >= filterTimestamp : purchaseDate <= filterTimestamp;
            });
        }

        if (filters.totalOrderValue) {
            const filterValue = Number(filters.totalOrderValue);
            filteredForExport = filteredForExport.filter(c => {
                return filters.totalOrderValueCondition === 'gte' ? c.totalSpent >= filterValue : c.totalSpent <= filterValue;
            });
        }

        if (filters.totalOrdersCount) {
            const filterCount = Number(filters.totalOrdersCount);
            filteredForExport = filteredForExport.filter(c => {
                return filters.totalOrdersCountCondition === 'gte' ? c.totalOrders >= filterCount : c.totalOrders <= filterCount;
            });
        }

        if (filteredForExport.length === 0) {
            alert("No customers found matching the specified criteria.");
            return;
        }

        const exportData = filteredForExport.map(c => ({
            'Name': c.name,
            'Email': c.email,
            'Phone': c.phone,
            'Total Spent (INR)': c.totalSpent.toFixed(2),
            'Total Orders': c.totalOrders,
            'Last Purchase Date': c.lastPurchase.toLocaleDateString()
        }));

        const worksheet = utils.json_to_sheet(exportData);
        const workbook = utils.book_new();
        utils.book_append_sheet(workbook, worksheet, 'Customers');
        writeFile(workbook, 'BiryaniCorner_Customers_Export.xlsx');
        setIsExportModalOpen(false);
    };

    const handleDeleteWithPasskey = async (passkey: string) => {
        const CORRECT_PASSKEY = '7979057085';
        if (passkey !== CORRECT_PASSKEY) {
            return false; // Indicates failure
        }

        try {
            const tableName = deleteAction === 'orders' ? 'orders' : 'users';

            const { error } = await supabase
                .from(tableName)
                .delete()
                .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all (workaround)

            if (error) throw error;

            setIsPasskeyModalOpen(false);
            return true;
        } catch (error) {
            console.error("Error deleting all documents:", error);
            setIsPasskeyModalOpen(false);
            return false;
        }
    };

    const OrderStatusPill = ({ status }) => {
        const colors = {
            'Delivered': 'bg-green-50 text-green-700 border-green-200',
            'Declined': 'bg-red-50 text-red-700 border-red-200',
            'default': 'bg-blue-50 text-blue-700 border-blue-200',
        };
        const colorClass = colors[status] || colors.default;

        return (
            <span className={`px-2.5 py-1 inline-flex text-xs leading-4 font-semibold rounded-full border ${colorClass}`}>
                {status}
            </span>
        );
    };

    const renderContent = () => {
        if (loading || dataLoading) {
            return <DatabasePageSkeleton />;
        }
        if (!user) {
            router.push('/dashboard/login');
            return <DatabasePageSkeleton />;
        }
        if (!['team.celvix@gmail.com', 'viewnvibecafe@gmail.com'].includes(user.email || '')) {
            return <AccessDenied />;
        }
        return (
            <main className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Database Management</h1>
                        <p className="text-sm text-gray-500 mt-1">View and manage all customer and order records.</p>
                    </div>
                </div>

                {/* Modern Tabs */}
                <div className="flex p-1 bg-gray-100 rounded-xl w-fit mb-6 border border-gray-200">
                    <button
                        onClick={() => setActiveTab('customers')}
                        className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${activeTab === 'customers'
                            ? 'bg-white text-gray-900 shadow-sm'
                            : 'text-gray-500 hover:text-gray-900'
                            }`}
                    >
                        Customers
                    </button>
                    <button
                        onClick={() => setActiveTab('orders')}
                        className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${activeTab === 'orders'
                            ? 'bg-white text-gray-900 shadow-sm'
                            : 'text-gray-500 hover:text-gray-900'
                            }`}
                    >
                        Orders
                    </button>
                </div>

                {/* Filter & Actions Bar */}
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="relative w-full sm:max-w-md">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder={activeTab === 'customers' ? "Search by name or phone..." : "Search by ID, name, items..."}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full border border-gray-200 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all"
                        />
                    </div>
                    <div className="flex items-center space-x-2 w-full sm:w-auto">
                        <button
                            onClick={() => setIsExportModalOpen(true)}
                            className="w-full sm:w-auto flex items-center justify-center space-x-2 text-sm font-semibold px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all"
                        >
                            <Download className="h-4 w-4" />
                            <span>Export</span>
                        </button>
                        <button
                            onClick={() => {
                                setDeleteAction(activeTab);
                                setIsPasskeyModalOpen(true);
                            }}
                            className="w-full sm:w-auto flex items-center justify-center space-x-2 text-sm font-semibold px-4 py-2.5 rounded-xl bg-red-50 border border-red-100 text-red-600 hover:bg-red-100 transition-all"
                        >
                            <Trash2 className="h-4 w-4" />
                            <span>Delete All</span>
                        </button>
                    </div>
                </div>

                {/* Main Table Card */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex-1">
                    {activeTab === 'customers' ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left align-middle">
                                <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b border-gray-100">
                                    <tr>
                                        <th scope="col" className="px-6 py-4 font-semibold">Customer</th>
                                        <th scope="col" className="px-6 py-4 font-semibold">Phone</th>
                                        <th scope="col" className="px-6 py-4 font-semibold">Address</th>
                                        <th scope="col" className="px-6 py-4 font-semibold text-center">Orders</th>
                                        <th scope="col" className="px-6 py-4 font-semibold text-right">Total Spent</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {paginatedCustomers.length === 0 ? (
                                        <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400">No customers found.</td></tr>
                                    ) : paginatedCustomers.map((customer, index) => (
                                        <tr key={index} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4 font-medium text-gray-900">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
                                                        <User className="h-4 w-4" />
                                                    </div>
                                                    <span className="truncate max-w-[120px]" title={customer.name}>{customer.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-gray-500">
                                                <div className="flex items-center gap-2">
                                                    {customer.phone || 'N/A'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-gray-500 max-w-[200px]">
                                                <div className="flex items-center gap-2 truncate">
                                                    <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-gray-300" />
                                                    <span className="truncate" title={customer.address}>{customer.address || 'N/A'}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                                    {customer.totalOrders}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <span className="font-semibold text-gray-900">₹{customer.totalSpent.toLocaleString()}</span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left align-middle">
                                <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b border-gray-100">
                                    <tr>
                                        <th scope="col" className="px-6 py-4 font-semibold">Order ID</th>
                                        <th scope="col" className="px-6 py-4 font-semibold">Customer</th>
                                        <th scope="col" className="px-6 py-4 font-semibold">Items</th>
                                        <th scope="col" className="px-6 py-4 font-semibold text-center">Status</th>
                                        <th scope="col" className="px-6 py-4 font-semibold text-right">Total</th>
                                        <th scope="col" className="px-6 py-4 font-semibold text-right">Date</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {paginatedOrders.length === 0 ? (
                                        <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-400">No orders found.</td></tr>
                                    ) : paginatedOrders.map((order) => (
                                        <tr key={order.docId} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">
                                                #{order.id}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-medium text-gray-900">{order.customer.name}</div>
                                                <div className="text-xs text-gray-500 mt-0.5">{order.customer.phone}</div>
                                            </td>
                                            <td className="px-6 py-4 text-gray-500 max-w-xs truncate" title={order.items}>
                                                {order.items}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <OrderStatusPill status={order.status} />
                                            </td>
                                            <td className="px-6 py-4 text-right font-semibold text-gray-900">
                                                ₹{order.total.toFixed(2)}
                                            </td>
                                            <td className="px-6 py-4 text-right text-xs text-gray-500">
                                                <div className="flex flex-col items-end">
                                                    <span>{new Date(order.created_at).toLocaleDateString()}</span>
                                                    <span className="text-[10px] text-gray-400">{new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Pagination Controls */}
                {totalEntries > 0 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
                        <p className="text-sm text-gray-500">
                            Showing <span className="font-semibold text-gray-900">{startIndex + 1}</span> to <span className="font-semibold text-gray-900">{Math.min(startIndex + entriesPerPage, totalEntries)}</span> of <span className="font-semibold text-gray-900">{totalEntries}</span> entries
                        </p>
                        <div className="flex items-center space-x-2">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-gray-600 bg-white"
                            >
                                <ChevronLeft size={16} />
                            </button>

                            <div className="flex items-center px-4 py-2 bg-white rounded-xl border border-gray-200 text-sm font-medium text-gray-700">
                                Page {currentPage} of {totalPages}
                            </div>

                            <button
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-gray-600 bg-white"
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                )}
            </main>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            <CustomerExportModal
                isOpen={isExportModalOpen}
                onClose={() => setIsExportModalOpen(false)}
                onExport={handleExportCustomers}
            />
            <PasskeyModal
                isOpen={isPasskeyModalOpen}
                onClose={() => setIsPasskeyModalOpen(false)}
                onConfirm={handleDeleteWithPasskey}
                title={`Delete All ${deleteAction === 'orders' ? 'Orders' : 'Customers'}`}
                message={`This action is irreversible and will permanently delete all ${deleteAction} records. Please enter the passkey to confirm.`}
            />

            {renderContent()}
        </div>
    );
};

export default DatabasePage;
