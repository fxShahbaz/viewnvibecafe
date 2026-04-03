'use client';



import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Mail, MailOpen, Trash2, Clock, ShieldAlert, User, CheckCircle2, RefreshCw, X } from 'lucide-react';
import { ConfirmationModal } from '@/components/ConfirmationModal';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MessagesSkeleton } from '@/components/skeletons/MessagesSkeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useDisableScroll } from '@/hooks/useDisableScroll';

const AccessDenied = () => (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-4 animate-in fade-in">
        <ShieldAlert className="h-12 w-12 text-red-500 mb-4" />
        <h1 className="text-xl font-bold text-gray-800">Access Denied</h1>
        <p className="text-muted-foreground text-sm mt-2">You do not have permission to view this page.</p>
    </div>
);

interface ContactMessage {
    id: string;
    name: string;
    email: string;
    message: string;
    status: 'unread' | 'read' | 'replied';
    created_at: string;
}

const MessageDetailModal = ({ message, isOpen, onClose, onToggleStatus }: {
    message: ContactMessage | null;
    isOpen: boolean;
    onClose: () => void;
    onToggleStatus: (id: string, status: string) => void;
}) => {
    useDisableScroll(isOpen);
    if (!isOpen || !message) return null;

    const handleToggleStatus = () => {
        onToggleStatus(message.id, message.status);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div
                className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="p-4 border-b border-gray-100 flex items-start justify-between sticky top-0 bg-white z-10 rounded-t-2xl">
                    <div className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-base font-bold">
                            {message.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-gray-900">{message.name}</h2>
                            <a href={`mailto:${message.email}`} className="text-xs text-blue-600 hover:underline">
                                {message.email}
                            </a>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 hover:bg-gray-100 rounded-full transition-colors"
                    >
                        <X className="h-4 w-4 text-gray-500" />
                    </button>
                </div>

                {/* Message Content */}
                <div className="p-6 space-y-4">
                    <div>
                        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Message</h3>
                        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                            {message.message}
                        </p>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-500 pt-4 border-t border-gray-100">
                        <Clock className="h-4 w-4" />
                        <span>
                            Received on {new Date(message.created_at).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                            })}
                        </span>
                    </div>

                    {message.status === 'unread' && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                            <div className="flex items-center gap-2 text-blue-700">
                                <Mail className="h-4 w-4" />
                                <span className="text-sm font-medium">This message is unread</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Actions Footer */}
                <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl flex gap-2">
                    {message.status === 'unread' ? (
                        <button
                            onClick={handleToggleStatus}
                            className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                        >
                            <CheckCircle2 className="h-4 w-4" />
                            Mark as Read
                        </button>
                    ) : (
                        <button
                            onClick={handleToggleStatus}
                            className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                        >
                            <MailOpen className="h-4 w-4" />
                            Mark as Unread
                        </button>
                    )}
                    <a
                        href={`mailto:${message.email}`}
                        className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                    >
                        <Mail className="h-4 w-4" />
                        Reply via Email
                    </a>
                    <button
                        onClick={onClose}
                        className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default function MessagesPage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const queryClient = useQueryClient();
    const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'read'>('unread');
    const [toast, setToast] = useState<string | null>(null);
    const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);

    const { data: messages = [], isLoading, isFetching } = useQuery({
        queryKey: ['messages'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('contact_messages')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            return data as ContactMessage[];
        },
        staleTime: 60 * 1000,
        enabled: !!user,
    });

    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/dashboard/login');
        }
    }, [user, authLoading, router]);

    // Real-time subscription
    useEffect(() => {
        if (!user) return;

        const channel = supabase
            .channel('messages-changes')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'contact_messages' },
                () => {
                    queryClient.invalidateQueries({ queryKey: ['messages'] });
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user, queryClient]);

    const toggleStatusMutation = useMutation({
        mutationFn: async ({ id, newStatus }: { id: string; newStatus: string }) => {
            const { error } = await supabase
                .from('contact_messages')
                .update({ status: newStatus })
                .eq('id', id);
            if (error) throw error;
        },
        onMutate: async ({ id, newStatus }) => {
            await queryClient.cancelQueries({ queryKey: ['messages'] });
            const previousMessages = queryClient.getQueryData<ContactMessage[]>(['messages']);

            queryClient.setQueryData<ContactMessage[]>(['messages'], (old) =>
                old?.map((msg) => (msg.id === id ? { ...msg, status: newStatus as any } : msg)) ?? []
            );

            // Show toast
            setToast(newStatus === 'read' ? 'Marked as read' : 'Marked as unread');
            setTimeout(() => setToast(null), 2000);

            return { previousMessages };
        },
        onError: (err, newTodo, context) => {
            if (context?.previousMessages) {
                queryClient.setQueryData(['messages'], context.previousMessages);
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['messages'] });
        },
    });



    const toggleStatus = (id: string, currentStatus: string) => {
        const newStatus = currentStatus === 'unread' ? 'read' : 'unread';
        toggleStatusMutation.mutate({ id, newStatus });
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

    if (authLoading || isLoading) return <MessagesSkeleton />;

    if (!user) return <MessagesSkeleton />;

    if (!['team.celvix@gmail.com', 'viewnvibecafe@gmail.com'].includes(user.email || '')) {
        return <AccessDenied />;
    }

    const unreadCount = messages.filter(m => m.status === 'unread').length;
    const readCount = messages.filter(m => m.status === 'read').length;

    const filteredMessages = messages.filter(m => {
        if (statusFilter === 'unread') return m.status === 'unread';
        if (statusFilter === 'read') return m.status === 'read';
        return true;
    });

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
            <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Messages</h1>
                            <Mail className="h-5 w-5 text-blue-500" />
                        </div>
                        <p className="text-gray-500 mt-1 text-sm">Manage inquiries from your contact form</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => queryClient.invalidateQueries({ queryKey: ['messages'] })}
                            disabled={isFetching}
                            className="p-2 text-gray-500 bg-white/80 hover:bg-white hover:text-gray-700 backdrop-blur rounded-full border border-gray-100 transition-all active:scale-95 disabled:opacity-50"
                            title="Refresh"
                        >
                            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
                        </button>
                        <div className="flex items-center gap-2 text-xs text-gray-500 bg-white/80 backdrop-blur px-3 py-2 rounded-full border border-gray-100">
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                            Live updates
                        </div>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-3 gap-3">
                    <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                        <p className="text-3xl font-bold text-gray-900">{messages.length}</p>
                        <p className="text-xs text-gray-500 mt-1">Total Messages</p>
                    </div>
                    <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-4 rounded-2xl shadow-lg shadow-blue-200/50 text-white">
                        <p className="text-3xl font-bold">{unreadCount}</p>
                        <p className="text-xs text-white/80 mt-1">Unread</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                        <p className="text-3xl font-bold text-gray-900">{readCount}</p>
                        <p className="text-xs text-gray-500 mt-1">Read</p>
                    </div>
                </div>

                {/* Messages List */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    {/* Header with Tabs */}
                    <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                                <Mail className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-gray-900">Inbox</h3>
                                <p className="text-xs text-gray-500">Contact form submissions</p>
                            </div>
                        </div>
                        {/* Tab Switch */}
                        <div className="flex bg-gray-100 rounded-lg p-1">
                            <button
                                onClick={() => setStatusFilter('unread')}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${statusFilter === 'unread'
                                    ? 'bg-white text-blue-600 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                Unread ({unreadCount})
                            </button>
                            <button
                                onClick={() => setStatusFilter('read')}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${statusFilter === 'read'
                                    ? 'bg-white text-green-600 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                Read ({readCount})
                            </button>
                            <button
                                onClick={() => setStatusFilter('all')}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${statusFilter === 'all'
                                    ? 'bg-white text-gray-700 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                All ({messages.length})
                            </button>
                        </div>
                    </div>

                    {/* Messages */}
                    {filteredMessages.length === 0 ? (
                        <div className="p-12 text-center">
                            <div className="w-16 h-16 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <CheckCircle2 className="h-8 w-8 text-green-500" />
                            </div>
                            <p className="font-medium text-gray-800">
                                {statusFilter === 'unread' ? 'All caught up! 🎉' : statusFilter === 'read' ? 'No read messages' : 'No messages yet'}
                            </p>
                            <p className="text-sm text-gray-500 mt-1">
                                {statusFilter === 'unread' ? 'No unread messages to review.' : statusFilter === 'read' ? 'Read messages will appear here.' : 'Messages will appear here when received.'}
                            </p>
                        </div>
                    ) : (
                        <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredMessages.map((msg) => (
                                <div
                                    key={msg.id}
                                    onClick={() => setSelectedMessage(msg)}
                                    className={`rounded-xl border p-5 transition-all cursor-pointer ${msg.status === 'unread'
                                        ? 'bg-blue-50/50 border-blue-200 hover:shadow-md hover:bg-blue-50'
                                        : 'bg-white border-gray-200 hover:shadow-sm'
                                        }`}
                                >
                                    {/* Header */}
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="flex items-center gap-2">
                                            <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-sm font-semibold text-gray-600">
                                                {msg.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <h4 className={`font-semibold text-sm ${msg.status === 'unread' ? 'text-gray-900' : 'text-gray-600'}`}>
                                                    {msg.name}
                                                </h4>
                                                <p className="text-xs text-gray-400 truncate max-w-[140px]">{msg.email}</p>
                                            </div>
                                        </div>
                                        {msg.status === 'unread' && (
                                            <span className="bg-blue-500 text-white px-2 py-0.5 rounded-full text-[10px] font-bold">NEW</span>
                                        )}
                                    </div>

                                    {/* Message */}
                                    <p className="text-sm text-gray-700 leading-relaxed line-clamp-3 mb-4">
                                        {msg.message}
                                    </p>

                                    {/* Footer */}
                                    <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                                        <div className="flex items-center gap-1 text-xs text-gray-400">
                                            <Clock className="h-3 w-3" />
                                            {formatTimeAgo(msg.created_at)}
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            {/* Reply via email */}
                                            <a
                                                href={`mailto:${msg.email}`}
                                                onClick={e => e.stopPropagation()}
                                                className="p-2 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-colors"
                                                title="Reply via email"
                                            >
                                                <Mail className="h-4 w-4" />
                                            </a>
                                            {/* Mark as read/unread */}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    toggleStatus(msg.id, msg.status);
                                                }}
                                                className={`p-2 rounded-lg transition-colors ${msg.status === 'unread'
                                                    ? 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                                                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                                                    }`}
                                                title={msg.status === 'unread' ? 'Mark as read' : 'Mark as unread'}
                                            >
                                                {msg.status === 'unread' ? (
                                                    <CheckCircle2 className="h-4 w-4" />
                                                ) : (
                                                    <MailOpen className="h-4 w-4" />
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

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
                            from { opacity: 0; transform: translateX(-50%) translateY(20px); }
                            to { opacity: 1; transform: translateX(-50%) translateY(0); }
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

            <MessageDetailModal
                message={selectedMessage}
                isOpen={!!selectedMessage}
                onClose={() => setSelectedMessage(null)}
                onToggleStatus={toggleStatus}
            />
        </div>
    );
}
