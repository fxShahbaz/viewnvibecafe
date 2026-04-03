'use client';



import { useState, useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LogOut, Search, PlusCircle, Calendar, Users, Clock, CheckCircle, XCircle, Trash2, ShieldAlert, Loader2, Phone, Filter, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import Image from 'next/image';
import { supabase, signOut } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import dynamic from 'next/dynamic';
import { useDisableScroll } from '@/hooks/useDisableScroll';
import { ReservationsSkeleton } from '@/components/skeletons/ReservationsSkeleton';

const ConfirmationModal = dynamic(() => import('@/components/ConfirmationModal').then(mod => mod.ConfirmationModal));

interface Reservation {
    id?: string;
    docId?: string;
    name: string;
    phone: string;
    email?: string;
    purpose?: string;
    date: string; // YYYY-MM-DD
    time: string; // HH:MM
    guests: number;
    status: 'Confirmed' | 'Pending' | 'Cancelled' | 'Completed';
    notes?: string;
    created_at?: string;
}

const AccessDenied = () => (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-4">
        <ShieldAlert className="h-12 w-12 text-red-500 mb-4" />
        <h1 className="text-xl font-bold text-gray-800">Access Denied</h1>
        <p className="text-muted-foreground text-sm mt-2">You do not have permission to view this page.</p>
    </div>
);

const AddReservationModal = ({ isOpen, onClose, onSave, isSaving }) => {
    useDisableScroll(isOpen);
    const [formData, setFormData] = useState<Partial<Reservation>>({
        name: '',
        phone: '',
        email: '',
        purpose: '',
        date: new Date().toISOString().split('T')[0],
        time: '19:00',
        guests: 2,
        status: 'Pending',
        notes: ''
    });

    if (!isOpen) return null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto border border-gray-100" onClick={e => e.stopPropagation()}>
                <div className="p-5 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white/95 backdrop-blur z-10">
                    <h2 className="text-lg font-bold text-gray-900">New Reservation</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors"><XCircle size={24} /></button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Customer Name</label>
                        <input type="text" name="name" required value={formData.name} onChange={handleChange} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all" placeholder="John Doe" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Phone</label>
                            <input type="tel" name="phone" required value={formData.phone} onChange={handleChange} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all" placeholder="+91..." />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Email (Opt)</label>
                            <input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all" placeholder="john@example.com" />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Date</label>
                            <input type="date" name="date" required value={formData.date} onChange={handleChange} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Time</label>
                            <input type="time" name="time" required value={formData.time} onChange={handleChange} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all" />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Guests</label>
                            <input type="number" name="guests" min="1" required value={formData.guests} onChange={handleChange} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Purpose</label>
                            <select name="purpose" value={formData.purpose} onChange={handleChange} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all bg-white">
                                <option value="">None</option>
                                <option value="Casual Dining">Casual Dining</option>
                                <option value="Birthday">Birthday</option>
                                <option value="Anniversary">Anniversary</option>
                                <option value="Business Meeting">Business Meeting</option>
                                <option value="Date">Date</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Status</label>
                        <select name="status" value={formData.status} onChange={handleChange} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all bg-white">
                            <option value="Pending">Pending</option>
                            <option value="Confirmed">Confirmed</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Notes</label>
                        <textarea name="notes" value={formData.notes} onChange={handleChange} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all h-24 resize-none" placeholder="Allergies, special requests..." />
                    </div>
                    <div className="flex justify-end pt-4 border-t border-gray-50">
                        <button type="button" onClick={onClose} className="mr-3 px-5 py-2.5 text-sm font-semibold rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors">Cancel</button>
                        <button type="submit" disabled={isSaving} className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-gray-900 text-white hover:bg-gray-800 transition-colors flex items-center shadow-lg shadow-gray-900/10">
                            {isSaving ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : null}
                            Save Reservation
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const ReservationsPage = () => {
    const router = useRouter();
    const { user, loading } = useAuth();
    const queryClient = useQueryClient();

    // Filter States
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [dateFilter, setDateFilter] = useState('Upcoming'); // Default to Upcoming to show relevant info first

    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [deleteId, setDeleteId] = useState<string | null>(null);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const entriesPerPage = 20;

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, statusFilter, dateFilter]);

    useEffect(() => {
        if (!loading && !user) {
            router.push('/dashboard/login');
        }
    }, [user, loading, router]);

    // React Query for reservations data
    const { data: reservations = [], isLoading: dataLoading } = useQuery({
        queryKey: ['reservations'],
        queryFn: async () => {
            console.log('[ReservationsPage] Fetching reservations...');
            const start = performance.now();
            const { data, error } = await supabase
                .from('reservations')
                .select('*')
                .order('date', { ascending: false });

            if (error) {
                console.error('[ReservationsPage] Fetch error:', error);
                throw error;
            }

            const fetchedReservations = (data || []).map(doc => ({ ...doc, docId: doc.id })) as Reservation[];
            // Sort by date and time locally
            fetchedReservations.sort((a, b) => {
                const dateA = new Date(`${a.date}T${a.time}`);
                const dateB = new Date(`${b.date}T${b.time}`);
                return dateB.getTime() - dateA.getTime();
            });

            console.log(`[ReservationsPage] Fetch completed in ${(performance.now() - start).toFixed(2)}ms`, fetchedReservations.length);
            return fetchedReservations;
        },
        enabled: !!user,
        staleTime: 60 * 1000,
    });

    // Real-time subscription for updates
    useEffect(() => {
        if (!user) return;

        let debounceTimer: NodeJS.Timeout;

        const reservationsChannel = supabase
            .channel('reservations-changes')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'reservations' },
                () => {
                    clearTimeout(debounceTimer);
                    debounceTimer = setTimeout(() => {
                        queryClient.invalidateQueries({ queryKey: ['reservations'] });
                    }, 2000);
                }
            )
            .subscribe();

        return () => {
            clearTimeout(debounceTimer);
            supabase.removeChannel(reservationsChannel);
        };
    }, [user, queryClient]);

    const handleAddReservation = async (data: Reservation) => {
        setIsSaving(true);
        try {
            const { error } = await supabase
                .from('reservations')
                .insert([{
                    ...data,
                    created_at: new Date().toISOString()
                }]);

            if (error) throw error;
            setIsAddModalOpen(false);
        } catch (error) {
            console.error("Error adding reservation:", error);
            alert("Failed to add reservation.");
        } finally {
            setIsSaving(false);
        }
    };

    const updateStatus = async (id: string, newStatus: string) => {
        try {
            const { error } = await supabase
                .from('reservations')
                .update({ status: newStatus })
                .eq('id', id);

            if (error) throw error;
        } catch (error) {
            console.error("Error updating status:", error);
        }
    };

    const deleteReservation = (id: string) => {
        setDeleteId(id);
    };

    const confirmDelete = async () => {
        if (!deleteId) return;
        try {
            const { error } = await supabase
                .from('reservations')
                .delete()
                .eq('id', deleteId);

            if (error) throw error;
            setDeleteId(null);
        } catch (error) {
            console.error("Error deleting reservation:", error);
        }
    };

    const filteredReservations = useMemo(() => {
        const todayStr = new Date().toISOString().split('T')[0];
        const tomorrowDate = new Date();
        tomorrowDate.setDate(tomorrowDate.getDate() + 1);
        const tomorrowStr = tomorrowDate.toISOString().split('T')[0];

        return reservations.filter(res => {
            // Search Filter
            const matchesSearch = res.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                res.phone.includes(searchQuery);

            if (!matchesSearch) return false;

            // Status Filter
            if (statusFilter !== 'All' && res.status !== statusFilter) return false;

            // Date Filter
            if (dateFilter === 'Today') {
                if (res.date !== todayStr) return false;
            } else if (dateFilter === 'Tomorrow') {
                if (res.date !== tomorrowStr) return false;
            } else if (dateFilter === 'Upcoming') {
                if (res.date < todayStr) return false;
            } else if (dateFilter === 'Past') {
                if (res.date >= todayStr) return false;
            }

            return true;
        });
    }, [reservations, searchQuery, statusFilter, dateFilter]);

    // Pagination Calculation
    const totalEntries = filteredReservations.length;
    const totalPages = Math.ceil(totalEntries / entriesPerPage);
    const startIndex = (currentPage - 1) * entriesPerPage;
    const paginatedReservations = filteredReservations.slice(startIndex, startIndex + entriesPerPage);

    const renderContent = () => {
        if (loading || dataLoading) {
            return <ReservationsSkeleton />;
        }
        if (!user) {
            router.push('/dashboard/login');
            return (
                <div className="flex items-center justify-center min-h-[60vh]">
                    <Loader2 className="animate-spin h-8 w-8 text-gray-900" />
                </div>
            );
        }
        if (!['team.celvix@gmail.com', 'viewnvibecafe@gmail.com'].includes(user.email || '')) {
            return <AccessDenied />;
        }
        return (
            <main className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Reservations</h1>
                        <p className="text-sm text-gray-500 mt-1">Manage table bookings and upcoming guests.</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => {
                                const headers = ['Name', 'Phone', 'Email', 'Date', 'Time', 'Guests', 'Purpose', 'Status', 'Notes'];
                                const rows = filteredReservations.map(res => [
                                    res.name,
                                    res.phone,
                                    res.email || '',
                                    res.date,
                                    res.time,
                                    String(res.guests),
                                    res.purpose || '',
                                    res.status,
                                    (res.notes || '').replace(/"/g, '""')
                                ]);
                                const csvContent = [headers.join(','), ...rows.map(row => row.map(cell => `"${cell}"`).join(','))].join('\n');
                                const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
                                const url = URL.createObjectURL(blob);
                                const link = document.createElement('a');
                                link.href = url;
                                link.download = `reservations-export-${new Date().toISOString().split('T')[0]}.csv`;
                                link.click();
                                URL.revokeObjectURL(url);
                            }}
                            className="flex items-center justify-center space-x-2 text-sm font-semibold px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-all"
                        >
                            <Download className="h-4 w-4" />
                            <span className="hidden sm:inline">Export</span>
                        </button>
                        <button
                            onClick={() => setIsAddModalOpen(true)}
                            className="flex items-center justify-center space-x-2 text-sm font-semibold px-5 py-2.5 rounded-xl bg-gray-900 text-white hover:bg-gray-800 transition-all shadow-lg shadow-gray-900/20 active:scale-95"
                        >
                            <PlusCircle className="h-4 w-4" />
                            <span>Add Reservation</span>
                        </button>
                    </div>
                </div>

                {/* Filter Bar */}
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6 flex flex-col md:flex-row gap-4 items-center">
                    <div className="relative w-full md:max-w-xs">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search by name or phone..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full border border-gray-200 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all"
                        />
                    </div>

                    <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
                        <div className="flex items-center gap-2 px-3 py-2.5 bg-gray-50 rounded-xl border border-gray-100 min-w-fit">
                            <Clock className="h-4 w-4 text-gray-500" />
                            <select
                                value={dateFilter}
                                onChange={(e) => setDateFilter(e.target.value)}
                                className="bg-transparent text-sm font-medium text-gray-700 outline-none cursor-pointer"
                            >
                                <option value="All">All Dates</option>
                                <option value="Today">Today</option>
                                <option value="Tomorrow">Tomorrow</option>
                                <option value="Upcoming">Upcoming</option>
                                <option value="Past">Past</option>
                            </select>
                        </div>

                        <div className="flex items-center gap-2 px-3 py-2.5 bg-gray-50 rounded-xl border border-gray-100 min-w-fit">
                            <Filter className="h-4 w-4 text-gray-500" />
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="bg-transparent text-sm font-medium text-gray-700 outline-none cursor-pointer"
                            >
                                <option value="All">All Statuses</option>
                                <option value="Pending">Pending</option>
                                <option value="Confirmed">Confirmed</option>
                                <option value="Completed">Completed</option>
                                <option value="Cancelled">Cancelled</option>
                            </select>
                        </div>

                        {/* Clear Filters Button (only shows if filters are active) */}
                        {(statusFilter !== 'All' || dateFilter !== 'Upcoming' || searchQuery) && (
                            <button
                                onClick={() => {
                                    setStatusFilter('All');
                                    setDateFilter('Upcoming');
                                    setSearchQuery('');
                                }}
                                className="px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 rounded-xl transition-colors whitespace-nowrap"
                            >
                                Clear
                            </button>
                        )}
                    </div>
                </div>

                {/* Data Table */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b border-gray-100">
                                <tr>
                                    <th scope="col" className="px-6 py-4 font-semibold">Customer</th>
                                    <th scope="col" className="px-6 py-4 font-semibold">Date & Time</th>
                                    <th scope="col" className="px-6 py-4 font-semibold">Guests</th>
                                    <th scope="col" className="px-6 py-4 font-semibold">Status</th>
                                    <th scope="col" className="px-6 py-4 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {paginatedReservations.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                                            <div className="flex flex-col items-center justify-center">
                                                <Calendar className="h-10 w-10 text-gray-300 mb-3" />
                                                <p className="font-medium">No reservations found.</p>
                                                <p className="text-xs text-gray-400 mt-1">
                                                    {statusFilter !== 'All' || dateFilter !== 'All' ? 'Try adjusting your filters.' : 'No reservations added yet.'}
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedReservations.map((res) => (
                                        <tr key={res.docId} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-semibold text-gray-900">{res.name}</span>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-xs text-gray-500 flex items-center bg-gray-100 px-2 py-0.5 rounded-md">
                                                            <Phone className="h-3 w-3 mr-1" /> {res.phone}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <div className="flex items-center text-gray-900 font-medium">
                                                        <Calendar className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                                                        {new Date(res.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                                                    </div>
                                                    <div className="flex items-center text-xs text-gray-500 mt-1">
                                                        <Clock className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                                                        {res.time}
                                                    </div>
                                                </div>
                                                {res.notes && <div className="text-xs text-amber-600 mt-1.5 bg-amber-50 px-2 py-0.5 rounded-md inline-block max-w-[200px] truncate">Note: {res.notes}</div>}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <div className="flex items-center text-gray-900 font-medium">
                                                        <Users className="h-4 w-4 mr-2 text-gray-400" />
                                                        {res.guests}
                                                    </div>
                                                    {res.purpose && (
                                                        <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full mt-1 w-fit border border-purple-100">
                                                            {res.purpose}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <select
                                                    value={res.status}
                                                    onChange={(e) => updateStatus(res.docId!, e.target.value)}
                                                    className={`text-xs font-semibold px-3 py-1.5 rounded-full border outline-none cursor-pointer appearance-none transition-all
                                                        ${res.status === 'Confirmed' ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100' :
                                                            res.status === 'Cancelled' ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100' :
                                                                res.status === 'Completed' ? 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200' :
                                                                    'bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100'}`}
                                                >
                                                    <option value="Pending">Pending</option>
                                                    <option value="Confirmed">Confirmed</option>
                                                    <option value="Completed">Completed</option>
                                                    <option value="Cancelled">Cancelled</option>
                                                </select>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={() => deleteReservation(res.docId!)}
                                                    className="text-gray-400 hover:text-red-600 p-2 hover:bg-red-50 rounded-full transition-all"
                                                    title="Delete Reservation"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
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
            <AddReservationModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onSave={handleAddReservation}
                isSaving={isSaving}
            />
            <ConfirmationModal
                isOpen={!!deleteId}
                onClose={() => setDeleteId(null)}
                onConfirm={confirmDelete}
                title="Delete Reservation"
                message="Are you sure you want to delete this reservation? This action cannot be undone."
            />

            {renderContent()}
        </div>
    );
};

export default ReservationsPage;
