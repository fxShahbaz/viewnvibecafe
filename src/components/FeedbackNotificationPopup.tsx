'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { X, Star, MessageSquare, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface FeedbackData {
    id: string;
    rating: number;
    message: string | null;
    customer_info: {
        name?: string;
        phone?: string;
        email?: string;
    } | null;
    created_at: string;
}

export function FeedbackNotificationPopup() {
    const router = useRouter();
    const [feedback, setFeedback] = useState<FeedbackData | null>(null);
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
        // Subscribe to real-time feedback inserts
        const channel = supabase
            .channel('feedback-notifications')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'feedback'
                },
                (payload) => {
                    const newFeedback = payload.new as FeedbackData;

                    // Skip if already processed
                    if (processedIds.current.has(newFeedback.id)) return;
                    processedIds.current.add(newFeedback.id);

                    // Show notification for all ratings (1-5)
                    setFeedback(newFeedback);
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
        router.push('/dashboard/ratings#customer-feedback');
    };

    if (!isVisible || !feedback) return null;

    const customerName = feedback.customer_info?.name || 'Someone';
    const isPositive = feedback.rating >= 4;
    const isNegative = feedback.rating <= 2;

    // Star colors based on rating
    const getStarColor = (rating: number) => {
        if (rating >= 4) return '#22c55e'; // green
        if (rating === 3) return '#eab308'; // yellow
        return '#ef4444'; // red
    };

    const starColor = getStarColor(feedback.rating);

    return (
        <div className="fixed top-4 right-4 z-[100] animate-in slide-in-from-top-2 fade-in duration-500 max-w-sm w-full">
            <div
                onClick={handleCardClick}
                className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] overflow-hidden cursor-pointer hover:shadow-[0_8px_40px_rgb(0,0,0,0.16)] transition-all duration-300 border border-gray-100/80"
            >
                {/* Gradient accent at top */}
                <div
                    className="h-1"
                    style={{
                        background: isPositive
                            ? 'linear-gradient(90deg, #22c55e, #10b981)'
                            : isNegative
                                ? 'linear-gradient(90deg, #ef4444, #f97316)'
                                : 'linear-gradient(90deg, #eab308, #f59e0b)'
                    }}
                />

                {/* Content */}
                <div className="p-4">
                    {/* Header Row */}
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                            {/* Icon */}
                            <div
                                className="w-10 h-10 rounded-full flex items-center justify-center"
                                style={{ backgroundColor: `${starColor}15` }}
                            >
                                {isPositive ? (
                                    <Sparkles className="h-5 w-5" style={{ color: starColor }} />
                                ) : (
                                    <MessageSquare className="h-5 w-5" style={{ color: starColor }} />
                                )}
                            </div>

                            {/* Title & Name */}
                            <div>
                                <h3 className="font-semibold text-gray-900 text-sm">
                                    {isPositive ? 'Great Feedback!' : isNegative ? 'New Feedback' : 'New Review'}
                                </h3>
                                <p className="text-xs text-gray-500">{customerName}</p>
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

                    {/* Rating Stars */}
                    <div className="flex items-center gap-0.5 mt-3">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                                key={star}
                                className="h-5 w-5 transition-transform"
                                fill={star <= feedback.rating ? starColor : '#e5e7eb'}
                                stroke={star <= feedback.rating ? starColor : '#e5e7eb'}
                                strokeWidth={1}
                            />
                        ))}
                        <span className="ml-2 text-sm font-medium text-gray-600">
                            {feedback.rating}.0
                        </span>
                    </div>

                    {/* Message Preview */}
                    {feedback.message && (
                        <p className="mt-3 text-sm text-gray-600 line-clamp-2 leading-relaxed">
                            "{feedback.message}"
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
                                className="h-full rounded-full transition-all duration-1000 ease-linear"
                                style={{
                                    width: `${(countdown / 30) * 100}%`,
                                    backgroundColor: starColor
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
