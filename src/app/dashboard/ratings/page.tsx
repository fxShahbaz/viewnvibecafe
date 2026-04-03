'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Star, MessageSquare, User, ShieldAlert, ExternalLink, TrendingUp, Phone, Sparkles, ArrowUpRight, Clock, CheckCircle2, Check, ChevronLeft, ChevronRight, MessageCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { WhatsAppTemplateModal } from '@/components/WhatsAppTemplateModal';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RatingsSkeleton } from '@/components/skeletons/RatingsSkeleton';
import { useDisableScroll } from '@/hooks/useDisableScroll';
import { X } from 'lucide-react';

interface FeedbackItem {
    id: string;
    rating: number;
    message: string;
    customer_info: { name?: string; phone?: string } | null;
    created_at: string;
    status: string;
}

interface RatingCount {
    star: number;
    count: number;
}

const AccessDenied = () => (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-4 animate-in fade-in">
        <ShieldAlert className="h-12 w-12 text-red-500 mb-4" />
        <h1 className="text-xl font-bold text-gray-800">Access Denied</h1>
        <p className="text-muted-foreground text-sm mt-2">You do not have permission to view this page.</p>
    </div>
);

const FeedbackDetailModal = ({ feedback, isOpen, onClose, onMarkAsResolved, onWhatsAppClick }: {
    feedback: FeedbackItem | null;
    isOpen: boolean;
    onClose: () => void;
    onMarkAsResolved: (id: string) => void;
    onWhatsAppClick: (name: string, phone: string) => void;
}) => {
    useDisableScroll(isOpen);
    if (!isOpen || !feedback) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div
                className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="p-5 border-b border-gray-100 sticky top-0 bg-white z-10 rounded-t-2xl">
                    <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white text-base font-bold shadow-md">
                                {feedback.customer_info?.name?.charAt(0).toUpperCase() || '?'}
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-gray-900">{feedback.customer_info?.name || 'Anonymous'}</h2>
                                {feedback.customer_info?.phone && (
                                    <a href={`tel:${feedback.customer_info.phone}`} className="text-xs text-blue-600 hover:underline">
                                        {feedback.customer_info.phone}
                                    </a>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-1.5 hover:bg-gray-100 rounded-full transition-colors"
                        >
                            <X className="h-4 w-4 text-gray-500" />
                        </button>
                    </div>

                    {/* Rating in Header */}
                    <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                        <div className="flex gap-0.5">
                            {[...Array(5)].map((_, i) => (
                                <Star
                                    key={i}
                                    className={`h-4 w-4 ${i < feedback.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`}
                                />
                            ))}
                        </div>
                        <span className="text-xs font-medium text-gray-600">
                            {feedback.rating} out of 5 stars
                        </span>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6 space-y-4">
                    {/* Feedback Message */}
                    <div>
                        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Feedback</h3>
                        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                            {feedback.message || 'No feedback message provided'}
                        </p>
                    </div>

                    {/* Timestamp */}
                    <div className="flex items-center gap-2 text-sm text-gray-500 pt-4 border-t border-gray-100">
                        <Clock className="h-4 w-4" />
                        <span>
                            Received on {new Date(feedback.created_at).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                            })}
                        </span>
                    </div>

                    {/* Status Badge */}
                    {feedback.status === 'resolved' ? (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                            <div className="flex items-center gap-2 text-green-700">
                                <CheckCircle2 className="h-4 w-4" />
                                <span className="text-sm font-medium">This feedback has been resolved</span>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                            <div className="flex items-center gap-2 text-amber-700">
                                <Clock className="h-4 w-4" />
                                <span className="text-sm font-medium">Pending follow-up</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
                    <div className="flex flex-wrap gap-2">
                        {feedback.customer_info?.phone && (
                            <>
                                <a
                                    href={`tel:${feedback.customer_info.phone}`}
                                    className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                                >
                                    <Phone className="h-4 w-4" />
                                    Call
                                </a>
                                <button
                                    onClick={() => {
                                        onWhatsAppClick(
                                            feedback.customer_info?.name || 'Customer',
                                            feedback.customer_info!.phone!
                                        );
                                        onClose();
                                    }}
                                    className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                                >
                                    <MessageCircle className="h-4 w-4" />
                                    WhatsApp
                                </button>
                            </>
                        )}
                        {feedback.status !== 'resolved' && (
                            <button
                                onClick={() => {
                                    onMarkAsResolved(feedback.id);
                                    onClose();
                                }}
                                className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                            >
                                <Check className="h-4 w-4" />
                                Mark as Resolved
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            className="ml-auto px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default function RatingsPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const queryClient = useQueryClient();
    const [toast, setToast] = useState<string | null>(null);

    // Mark feedback as resolved
    const markAsResolved = async (id: string) => {
        try {
            const { error } = await supabase
                .from('feedback')
                .update({ status: 'resolved' })
                .eq('id', id);

            if (error) throw error;

            // Show toast
            setToast('Marked as resolved');
            setTimeout(() => setToast(null), 2000);

            // Refresh the feedback list
            queryClient.invalidateQueries({ queryKey: ['feedback'] });
        } catch (error) {
            console.error('Error marking as resolved:', error);
        }
    };

    // Fetch feedbacks (1-3 star ratings with customer details)
    const { data: feedbacks = [], isLoading, isFetching: isFetchingFeedback } = useQuery({
        queryKey: ['feedback'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('feedback')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data as FeedbackItem[];
        },
        enabled: !!user,
        staleTime: 60 * 1000,
    });

    // Fetch rating counts (4-5 star Google Maps redirects)
    const { data: ratingCounts = [], isFetching: isFetchingCounts } = useQuery({
        queryKey: ['rating_counts'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('rating_counts')
                .select('*')
                .order('star', { ascending: false });

            if (error) return [];
            return data as RatingCount[];
        },
        enabled: !!user,
        staleTime: 60 * 1000,
    });

    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/dashboard/login');
        }
    }, [user, authLoading, router]);

    // Real-time subscription for feedback updates
    useEffect(() => {
        if (!user) return;

        let debounceTimer: NodeJS.Timeout;

        const feedbackChannel = supabase
            .channel('feedback-changes')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'feedback' },
                () => {
                    // Debounce to prevent rapid re-fetches
                    clearTimeout(debounceTimer);
                    debounceTimer = setTimeout(() => {
                        queryClient.invalidateQueries({ queryKey: ['feedback'] });
                    }, 300);
                }
            )
            .subscribe();

        // Also subscribe to rating_counts changes
        const ratingCountsChannel = supabase
            .channel('rating-counts-changes')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'rating_counts' },
                () => {
                    clearTimeout(debounceTimer);
                    debounceTimer = setTimeout(() => {
                        queryClient.invalidateQueries({ queryKey: ['rating_counts'] });
                    }, 300);
                }
            )
            .subscribe();

        return () => {
            clearTimeout(debounceTimer);
            supabase.removeChannel(feedbackChannel);
            supabase.removeChannel(ratingCountsChannel);
        };
    }, [user, queryClient]);

    // Calculate stats
    const fiveStarCount = ratingCounts.find(rc => rc.star === 5)?.count || 0;
    const fourStarCount = ratingCounts.find(rc => rc.star === 4)?.count || 0;
    const googleMapsRedirects = fiveStarCount + fourStarCount;
    const totalFeedbacks = feedbacks.length;
    const pendingFollowUps = feedbacks.filter(f => f.status !== 'resolved').length;

    // Pagination & Filter
    const ITEMS_PER_PAGE = 15;
    const [currentPage, setCurrentPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'resolved'>('pending');

    // WhatsApp Modal State
    const { settings } = useSettings();
    const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState<{ name: string; phone: string } | null>(null);
    const [selectedFeedback, setSelectedFeedback] = useState<FeedbackItem | null>(null);

    const handleWhatsAppClick = (name: string, phone: string) => {
        setSelectedCustomer({ name, phone });
        setWhatsAppModalOpen(true);
    };

    // Filter feedbacks by status
    const filteredFeedbacks = feedbacks.filter(f => {
        if (statusFilter === 'pending') return f.status !== 'resolved';
        if (statusFilter === 'resolved') return f.status === 'resolved';
        return true; // 'all'
    });

    const totalPages = Math.ceil(filteredFeedbacks.length / ITEMS_PER_PAGE);
    const paginatedFeedbacks = filteredFeedbacks.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    // Reset to page 1 when filter changes
    const handleFilterChange = (filter: 'all' | 'pending' | 'resolved') => {
        setStatusFilter(filter);
        setCurrentPage(1);
    };

    const formatTimeAgo = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays}d ago`;
        return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    };

    if (authLoading || isLoading) {
        return <RatingsSkeleton />;
    }

    if (!user) return <RatingsSkeleton />;

    if (!['team.celvix@gmail.com', 'viewnvibecafe@gmail.com'].includes(user.email || '')) {
        return <AccessDenied />;
    }


    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
            <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Customer Feedback</h1>
                            <Sparkles className="h-5 w-5 text-amber-500" />
                        </div>
                        <p className="text-gray-500 mt-1 text-sm">Monitor ratings and improve customer experience</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => {
                                queryClient.invalidateQueries({ queryKey: ['feedback'] });
                                queryClient.invalidateQueries({ queryKey: ['rating_counts'] });
                            }}
                            disabled={isFetchingFeedback || isFetchingCounts}
                            className="p-2 text-gray-500 bg-white/80 hover:bg-white hover:text-gray-700 backdrop-blur rounded-full border border-gray-100 transition-all active:scale-95 disabled:opacity-50"
                            title="Refresh Data"
                        >
                            <RefreshCw className={`h-4 w-4 ${(isFetchingFeedback || isFetchingCounts) ? 'animate-spin' : ''}`} />
                        </button>
                        <div className="flex items-center gap-2 text-xs text-gray-500 bg-white/80 backdrop-blur px-3 py-2 rounded-full border border-gray-100">
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                            Live updates enabled
                        </div>
                    </div>
                </div>

                {/* Stats Grid - Modern Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">

                    {/* Google Maps Redirects - Hero Card */}
                    <div className="col-span-2 lg:col-span-1 bg-gradient-to-br from-emerald-500 to-green-600 p-5 rounded-2xl shadow-lg shadow-green-200/50 text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
                        <div className="relative">
                            <div className="flex items-center justify-between mb-3">
                                <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
                                    <ExternalLink className="h-5 w-5" />
                                </div>
                                <span className="text-xs font-medium bg-white/20 px-2 py-1 rounded-full backdrop-blur-sm">
                                    4-5 ★
                                </span>
                            </div>
                            <p className="text-4xl font-bold">{googleMapsRedirects}</p>
                            <p className="text-sm text-white/80 mt-1 font-medium">Google Reviews</p>
                            <div className="flex items-center gap-1 mt-2 text-xs text-white/70">
                                <ArrowUpRight className="h-3 w-3" />
                                Redirected to Maps
                            </div>
                        </div>
                    </div>

                    {/* 5-Star Count */}
                    <div className="bg-white p-4 md:p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex gap-0.5">
                                {[1, 2, 3, 4, 5].map(i => (
                                    <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
                                ))}
                            </div>
                            <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">EXCELLENT</span>
                        </div>
                        <p className="text-3xl font-bold text-gray-900">{fiveStarCount}</p>
                        <p className="text-xs text-gray-500 mt-1">5-Star Ratings</p>
                    </div>

                    {/* 4-Star Count */}
                    <div className="bg-white p-4 md:p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex gap-0.5">
                                {[1, 2, 3, 4].map(i => (
                                    <Star key={i} className="h-3 w-3 fill-blue-400 text-blue-400" />
                                ))}
                                <Star className="h-3 w-3 text-gray-200" />
                            </div>
                            <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">GREAT</span>
                        </div>
                        <p className="text-3xl font-bold text-gray-900">{fourStarCount}</p>
                        <p className="text-xs text-gray-500 mt-1">4-Star Ratings</p>
                    </div>

                    {/* Needs Attention */}
                    <div className="bg-gradient-to-br from-orange-50 to-red-50 p-4 md:p-5 rounded-2xl border border-orange-100 relative overflow-hidden">
                        <div className="absolute -bottom-4 -right-4 w-20 h-20 bg-orange-100/50 rounded-full"></div>
                        <div className="relative">
                            <div className="flex items-center justify-between mb-3">
                                <div className="p-2 bg-orange-100 rounded-xl">
                                    <MessageSquare className="h-4 w-4 text-orange-600" />
                                </div>
                                <span className="text-[10px] font-bold text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full">1-3 ★</span>
                            </div>
                            <p className="text-3xl font-bold text-gray-900">{totalFeedbacks}</p>
                            <p className="text-xs text-orange-700 mt-1 font-medium">Need Follow-up</p>
                        </div>
                    </div>
                </div>

                {/* How it Works - Compact */}
                <div className="bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 border border-indigo-100/50 rounded-2xl p-4 flex items-center gap-4">
                    <div className="hidden sm:flex items-center justify-center w-10 h-10 bg-white rounded-xl shadow-sm border border-indigo-100">
                        <TrendingUp className="h-5 w-5 text-indigo-500" />
                    </div>
                    <div className="flex-1">
                        <p className="text-sm text-gray-800">
                            <span className="font-semibold text-green-600">★ 4-5 stars</span>
                            <span className="text-gray-400 mx-2">→</span>
                            <span className="text-gray-600">Counted & redirected to Google Maps for public review</span>
                            <span className="text-gray-300 mx-3">|</span>
                            <span className="font-semibold text-orange-600">★ 1-3 stars</span>
                            <span className="text-gray-400 mx-2">→</span>
                            <span className="text-gray-600">Contact collected for follow-up</span>
                        </p>
                    </div>
                </div>

                {/* Feedback List */}
                <div id="customer-feedback" className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden scroll-mt-20">
                    <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-orange-100 rounded-lg">
                                <MessageSquare className="h-4 w-4 text-orange-600" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-gray-900">Customer Feedback</h3>
                                <p className="text-xs text-gray-500">Customers who need your attention</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            {/* Tab Switch */}
                            <div className="flex bg-gray-100 rounded-lg p-1">
                                <button
                                    onClick={() => handleFilterChange('pending')}
                                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${statusFilter === 'pending'
                                        ? 'bg-white text-orange-600 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    Pending ({pendingFollowUps})
                                </button>
                                <button
                                    onClick={() => handleFilterChange('resolved')}
                                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${statusFilter === 'resolved'
                                        ? 'bg-white text-green-600 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    Resolved ({feedbacks.length - pendingFollowUps})
                                </button>
                                <button
                                    onClick={() => handleFilterChange('all')}
                                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${statusFilter === 'all'
                                        ? 'bg-white text-gray-700 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    All ({feedbacks.length})
                                </button>
                            </div>
                        </div>
                    </div>

                    {filteredFeedbacks.length === 0 ? (
                        <div className="p-12 text-center">
                            <div className="w-16 h-16 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <CheckCircle2 className="h-8 w-8 text-green-500" />
                            </div>
                            <p className="font-medium text-gray-800">
                                {statusFilter === 'pending' ? 'All caught up! 🎉' : statusFilter === 'resolved' ? 'No resolved feedback yet' : 'No feedback yet'}
                            </p>
                            <p className="text-sm text-gray-500 mt-1">
                                {statusFilter === 'pending' ? 'No pending feedback to address right now.' : statusFilter === 'resolved' ? 'Resolved feedback will appear here.' : 'Feedback will appear here when received.'}
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {paginatedFeedbacks.map((item) => {
                                    const isResolved = item.status === 'resolved';

                                    return (
                                        <div
                                            key={item.id}
                                            className={`rounded-xl border p-5 transition-all ${isResolved
                                                ? 'bg-white border-gray-200 shadow-sm'
                                                : 'bg-amber-50/50 border-amber-200 hover:shadow-md hover:bg-amber-50'
                                                }`}
                                        >
                                            {/* Stars + Time + Status */}
                                            <div className="flex items-center justify-between mb-3">
                                                <div className="flex items-center gap-2">
                                                    <div className="flex gap-0.5">
                                                        {[...Array(5)].map((_, i) => (
                                                            <Star
                                                                key={i}
                                                                className={`h-4 w-4 ${i < item.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`}
                                                            />
                                                        ))}
                                                    </div>
                                                    {isResolved && (
                                                        <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                                                            <Check className="h-3.5 w-3.5" />
                                                            Resolved
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-xs text-gray-500">{formatTimeAgo(item.created_at)}</span>
                                            </div>

                                            {/* Message */}
                                            <div
                                                onClick={() => setSelectedFeedback(item)}
                                                className="cursor-pointer group"
                                            >
                                                <p className={`text-sm mb-4 leading-relaxed line-clamp-3 ${item.message ? 'text-gray-700' : 'text-gray-400 italic'}`}>
                                                    {item.message || 'No feedback message'}
                                                </p>
                                                {item.message && item.message.length > 150 && (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setSelectedFeedback(item);
                                                        }}
                                                        className="text-xs text-blue-600 hover:text-blue-700 font-medium mb-4"
                                                    >
                                                        See more...
                                                    </button>
                                                )}
                                            </div>

                                            {/* Customer + Actions */}
                                            <div className="flex items-center justify-between pt-3 border-t border-gray-100 gap-2">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-semibold text-gray-600 flex-shrink-0">
                                                        {item.customer_info?.name?.charAt(0).toUpperCase() || '?'}
                                                    </div>
                                                    <div className="text-xs min-w-0">
                                                        <p className="font-semibold text-gray-800 truncate">{item.customer_info?.name || 'Anonymous'}</p>
                                                        <p className="text-gray-500 truncate">{item.customer_info?.phone || 'No phone'}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                                    {item.customer_info?.phone && (
                                                        <>
                                                            <button
                                                                onClick={() => handleWhatsAppClick(item.customer_info?.name || 'Customer', item.customer_info!.phone!)}
                                                                className="p-2 rounded-lg text-green-700 bg-green-50 hover:bg-green-100 transition-colors border border-green-200"
                                                                title="Chat on WhatsApp"
                                                            >
                                                                <MessageCircle className="h-4 w-4" />
                                                            </button>
                                                            <a
                                                                href={`tel:${item.customer_info.phone}`}
                                                                className="p-2 rounded-lg text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors border border-blue-200"
                                                                title="Call"
                                                            >
                                                                <Phone className="h-4 w-4" />
                                                            </a>
                                                        </>
                                                    )}
                                                    {!isResolved && (
                                                        <button
                                                            onClick={() => markAsResolved(item.id)}
                                                            className="p-2 rounded-lg text-gray-600 bg-gray-100 hover:bg-gray-200 hover:text-gray-800 transition-colors"
                                                            title="Mark as resolved"
                                                        >
                                                            <Check className="h-4 w-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Pagination Controls */}
                            {totalPages > 1 && (
                                <div className="flex items-center justify-between px-5 py-4 border-t bg-gray-50/50">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                        className="flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                        Previous
                                    </button>
                                    <span className="text-sm text-gray-500">
                                        Page <span className="font-semibold text-gray-700">{currentPage}</span> of <span className="font-semibold text-gray-700">{totalPages}</span>
                                    </span>
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                        disabled={currentPage === totalPages}
                                        className="flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                    >
                                        Next
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            <FeedbackDetailModal
                feedback={selectedFeedback}
                isOpen={!!selectedFeedback}
                onClose={() => setSelectedFeedback(null)}
                onMarkAsResolved={markAsResolved}
                onWhatsAppClick={handleWhatsAppClick}
            />

            <WhatsAppTemplateModal
                isOpen={whatsAppModalOpen}
                onClose={() => setWhatsAppModalOpen(false)}
                customerName={selectedCustomer?.name || ''}
                customerPhone={selectedCustomer?.phone || ''}
                restaurantName={settings?.business_name || 'View N Vibe'}
                googleReviewLink={settings?.google_review_link || ''}
            />

            {/* Toast Notification */}
            {toast && (
                <div
                    className="fixed bottom-6 left-1/2 z-50"
                    style={{
                        animation: 'riseUp 0.3s ease-out forwards',
                        transform: 'translateX(-50%)'
                    }}
                >
                    <style>{`
                        @keyframes riseUp {
                            from { opacity: 0; transform: translateY(20px); }
                            to { opacity: 1; transform: translateY(0); }
                        }
                    `}</style>
                    <div className="bg-gray-900 text-white px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2">
                        <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                        </div>
                        <span className="text-sm font-medium">{toast}</span>
                    </div>
                </div>
            )}
        </div>
    );
}
