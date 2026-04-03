'use client';

import { useState, useEffect } from 'react';
import { Clock, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface WorkingHours {
    [key: string]: {
        open: string;
        close: string;
        isClosed: boolean;
    };
}

export function ClosedNotification() {
    const [isClosed, setIsClosed] = useState(false);
    const [closingMessage, setClosingMessage] = useState('We are currently closed');
    const [isDismissed, setIsDismissed] = useState(false);

    useEffect(() => {
        const checkIfClosed = async () => {
            try {
                const { data, error } = await supabase
                    .from('restaurant_settings')
                    .select('working_hours')
                    .single();

                if (error || !data?.working_hours) {
                    return;
                }

                const workingHours: WorkingHours = data.working_hours;
                const now = new Date();
                const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
                const today = dayNames[now.getDay()];
                const todayHours = workingHours[today];

                if (!todayHours) {
                    return;
                }

                // Check if today is marked as closed
                if (todayHours.isClosed) {
                    setIsClosed(true);
                    setClosingMessage('We are closed today');
                    return;
                }

                // Parse current time
                const currentHour = now.getHours();
                const currentMinute = now.getMinutes();
                const currentTime = currentHour * 60 + currentMinute;

                // Parse opening time
                const [openHour, openMinute] = todayHours.open.split(':').map(Number);
                const openTime = openHour * 60 + openMinute;

                // Parse closing time
                const [closeHour, closeMinute] = todayHours.close.split(':').map(Number);
                const closeTime = closeHour * 60 + closeMinute;

                // Check if current time is outside working hours
                if (currentTime < openTime) {
                    setIsClosed(true);
                    setClosingMessage(`We open at ${todayHours.open}`);
                } else if (currentTime >= closeTime) {
                    setIsClosed(true);
                    setClosingMessage(`We are closed. Opening tomorrow`);
                } else {
                    setIsClosed(false);
                }
            } catch (err) {
                console.error('Error checking working hours:', err);
            }
        };

        checkIfClosed();

        // Check every minute
        const interval = setInterval(checkIfClosed, 60000);
        return () => clearInterval(interval);
    }, []);

    if (!isClosed || isDismissed) {
        return null;
    }

    return (
        <>
            <style>{`
                @keyframes popupRiseUp {
                    from { opacity: 0; transform: translateX(-50%) translateY(20px); }
                    to { opacity: 1; transform: translateX(-50%) translateY(0); }
                }
            `}</style>
            <div
                className="fixed top-6 left-1/2 z-[100] w-[calc(100%-2rem)] max-w-md"
                style={{ animation: 'popupRiseUp 0.4s ease-out forwards' }}
            >
                <div className="bg-slate-900/90 backdrop-blur-xl border border-white/10 text-white p-4 rounded-2xl shadow-2xl shadow-black/20 flex items-center justify-between gap-4 ring-1 ring-white/5">
                    <div className="flex items-center gap-4">
                        <div className="bg-orange-500/20 p-2.5 rounded-xl border border-orange-500/20 shrink-0">
                            <Clock className="h-5 w-5 text-orange-400" />
                        </div>
                        <div>
                            <h3 className="font-bold text-sm text-white tracking-wide">Restaurant Closed</h3>
                            <p className="text-xs text-slate-400 mt-0.5 font-medium">{closingMessage}.</p>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsDismissed(true)}
                        className="p-2 hover:bg-white/10 rounded-xl transition-all active:scale-95 shrink-0 text-slate-400 hover:text-white"
                        aria-label="Dismiss"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </>
    );
}
