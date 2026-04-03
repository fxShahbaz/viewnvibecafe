'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { X, Calendar, Users, Clock } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface ReservationData {
    id: string;
    name: string;
    phone: string;
    email?: string;
    purpose?: string;
    date: string;
    time: string;
    guests: number;
    status: string;
    created_at: string;
}

export function ReservationNotificationPopup() {
    const router = useRouter();
    const [reservation, setReservation] = useState<ReservationData | null>(null);
    const [countdown, setCountdown] = useState(30);
    const [isVisible, setIsVisible] = useState(false);
    const countdownRef = useRef<NodeJS.Timeout | null>(null);
    const processedIds = useRef<Set<string>>(new Set());
    const audioRef = useRef<HTMLAudioElement | null>(null);

    // Initialize audio on mount
    useEffect(() => {
        audioRef.current = new Audio('/notification.mp3');
        audioRef.current.preload = 'auto';
        audioRef.current.volume = 1.0;
    }, []);

    // Play notification sound function
    const playNotificationSound = () => {
        try {
            if (audioRef.current) {
                audioRef.current.currentTime = 0; // Reset to start
                audioRef.current.play().catch(e => {
                    console.log("Audio autoplay blocked - will play on next user interaction", e);
                });
            }
        } catch (e) {
            console.log("Audio not supported", e);
        }
    };

    useEffect(() => {
        // Subscribe to real-time reservation inserts
        const channel = supabase
            .channel('reservation-notifications')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'reservations'
                },
                (payload) => {
                    const newReservation = payload.new as ReservationData;

                    // Skip if already processed
                    if (processedIds.current.has(newReservation.id)) return;
                    processedIds.current.add(newReservation.id);

                    // Show notification
                    setReservation(newReservation);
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
        router.push('/dashboard/reservations');
    };

    if (!isVisible || !reservation) return null;

    // Format date and time for display
    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const formatTime = (timeStr: string) => {
        // timeStr is in HH:MM:SS format
        const [hours, minutes] = timeStr.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour % 12 || 12;
        return `${displayHour}:${minutes} ${ampm}`;
    };

    return (
        <div className="fixed top-4 right-4 z-[100] animate-in slide-in-from-top-2 fade-in duration-500 max-w-sm w-full">
            <div
                onClick={handleCardClick}
                className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] overflow-hidden cursor-pointer hover:shadow-[0_8px_40px_rgb(0,0,0,0.16)] transition-all duration-300 border border-gray-100/80"
            >
                {/* Gradient accent at top */}
                <div
                    className="h-1"
                    style={{ background: 'linear-gradient(90deg, #f97316, #fb923c)' }}
                />

                {/* Content */}
                <div className="p-4">
                    {/* Header Row */}
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                            {/* Icon */}
                            <div className="w-10 h-10 rounded-full flex items-center justify-center bg-orange-50">
                                <Calendar className="h-5 w-5 text-orange-500" />
                            </div>

                            {/* Title & Name */}
                            <div>
                                <h3 className="font-semibold text-gray-900 text-sm">
                                    New Reservation!
                                </h3>
                                <p className="text-xs text-gray-500">{reservation.name}</p>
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

                    {/* Reservation Details */}
                    <div className="mt-3 space-y-2">
                        {/* Phone */}
                        <div className="flex items-center gap-2 text-xs">
                            <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                                📞 {reservation.phone}
                            </span>
                        </div>

                        {/* Date & Time */}
                        <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1.5 text-sm text-gray-700">
                                <Calendar className="h-4 w-4 text-orange-500" />
                                <span className="font-medium">{formatDate(reservation.date)}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-sm text-gray-700">
                                <Clock className="h-4 w-4 text-orange-500" />
                                <span className="font-medium">{formatTime(reservation.time)}</span>
                            </div>
                        </div>

                        {/* Guests */}
                        <div className="flex items-center gap-1.5 text-sm text-gray-700">
                            <Users className="h-4 w-4 text-orange-500" />
                            <span className="font-medium">{reservation.guests} {reservation.guests === 1 ? 'Guest' : 'Guests'}</span>
                        </div>

                        {/* Purpose */}
                        {reservation.purpose && (
                            <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed mt-2">
                                <span className="font-medium">Purpose:</span> {reservation.purpose}
                            </p>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                        <span className="text-xs text-gray-400">
                            Click to view • {countdown}s
                        </span>

                        {/* Progress bar */}
                        <div className="w-12 h-1 bg-gray-100 rounded-full overflow-hidden">
                            <div
                                className="h-full rounded-full transition-all duration-1000 ease-linear bg-orange-500"
                                style={{ width: `${(countdown / 30) * 100}%` }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
