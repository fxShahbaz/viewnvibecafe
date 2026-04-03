'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { X, Mail, User } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface MessageData {
    id: string;
    name: string;
    email: string;
    message: string;
    created_at: string;
    read: boolean;
}

export function MessageNotificationPopup() {
    const router = useRouter();
    const [messageData, setMessageData] = useState<MessageData | null>(null);
    const [countdown, setCountdown] = useState(30);
    const [isVisible, setIsVisible] = useState(false);
    const countdownRef = useRef<NodeJS.Timeout | null>(null);
    const processedIds = useRef<Set<string>>(new Set());

    // Play notification sound function
    const playNotificationSound = () => {
        try {
            const audio = new Audio('/notification.mp3');
            audio.volume = 1.0;
            audio.play().catch(e => {
                console.log("Audio autoplay blocked - will play on next user interaction");
            });
        } catch (e) {
            console.log("Audio not supported");
        }
    };

    useEffect(() => {
        // Subscribe to real-time contact_messages inserts
        const channel = supabase
            .channel('message-notifications')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'contact_messages'
                },
                (payload) => {
                    const newMessage = payload.new as MessageData;

                    // Skip if already processed
                    if (processedIds.current.has(newMessage.id)) return;
                    processedIds.current.add(newMessage.id);

                    // Show notification
                    setMessageData(newMessage);
                    setCountdown(30);
                    setIsVisible(true);

                    // Play notification sound
                    playNotificationSound();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
            if (countdownRef.current) {
                clearInterval(countdownRef.current);
            }
        };
    }, []);

    // Countdown timer
    useEffect(() => {
        if (!isVisible) return;

        countdownRef.current = setInterval(() => {
            setCountdown(prev => {
                if (prev <= 1) {
                    setIsVisible(false);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => {
            if (countdownRef.current) {
                clearInterval(countdownRef.current);
            }
        };
    }, [isVisible]);

    const handleClose = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsVisible(false);
        if (countdownRef.current) {
            clearInterval(countdownRef.current);
        }
    };

    const handleCardClick = () => {
        setIsVisible(false);
        if (countdownRef.current) {
            clearInterval(countdownRef.current);
        }
        router.push('/dashboard/messages');
    };

    if (!isVisible || !messageData) return null;

    return (
        <div className="fixed top-4 right-4 z-[100] animate-in slide-in-from-top-2 fade-in duration-500 max-w-sm w-full">
            <div
                onClick={handleCardClick}
                className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] overflow-hidden cursor-pointer hover:shadow-[0_8px_40px_rgb(0,0,0,0.16)] transition-all duration-300 border border-gray-100/80"
            >
                {/* Gradient accent at top */}
                <div
                    className="h-1"
                    style={{ background: 'linear-gradient(90deg, #3b82f6, #6366f1)' }}
                />

                {/* Content */}
                <div className="p-4">
                    {/* Header Row */}
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                            {/* Icon */}
                            <div className="w-10 h-10 rounded-full flex items-center justify-center bg-blue-50">
                                <Mail className="h-5 w-5 text-blue-500" />
                            </div>

                            {/* Title & Name */}
                            <div>
                                <h3 className="font-semibold text-gray-900 text-sm">
                                    New Message!
                                </h3>
                                <p className="text-xs text-gray-500">{messageData.name}</p>
                            </div>
                        </div>

                        {/* Close Button */}
                        <button
                            onClick={handleClose}
                            className="p-1.5 hover:bg-gray-100 rounded-full transition-colors -mr-1 -mt-1"
                        >
                            <X className="h-4 w-4 text-gray-400" />
                        </button>
                    </div>

                    {/* Email badge */}
                    <div className="flex items-center gap-2 mt-3">
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                            {messageData.email}
                        </span>
                    </div>

                    {/* Message Preview */}
                    {messageData.message && (
                        <p className="mt-3 text-sm text-gray-600 line-clamp-2 leading-relaxed">
                            "{messageData.message}"
                        </p>
                    )}

                    {/* Footer */}
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                        <span className="text-xs text-gray-400">
                            Click to view • {countdown}s
                        </span>

                        {/* Progress bar */}
                        <div className="w-12 h-1 bg-gray-100 rounded-full overflow-hidden">
                            <div
                                className="h-full rounded-full transition-all duration-1000 ease-linear bg-blue-500"
                                style={{ width: `${(countdown / 30) * 100}%` }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
