'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function DebugBookingPage() {
    const [logs, setLogs] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);

    const log = (msg: string) => setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${msg}`]);

    const attemptBooking = async () => {
        setLoading(true);
        const randomStr = Math.floor(Math.random() * 900000);
        const bookingData = {
            name: `Debug Guest ${randomStr}`,
            phone: '9999999999',
            date: new Date().toISOString().split('T')[0],
            time: '19:00',
            guests: 2,
            status: 'Pending'
        };

        log(`Attempting Booking Insert...`);
        const { data, error } = await supabase.from('reservations').insert(bookingData).select();

        if (error) log(`Booking Failed: ${error.message} (${error.code})`);
        else log(`Booking Success: ${data?.[0]?.id}`);

        setLoading(false);
    };

    return (
        <div className="p-8">
            <h1 className="text-2xl font-bold mb-4">Booking RLS Debugger</h1>
            <button onClick={attemptBooking} disabled={loading} className="bg-blue-500 text-white px-4 py-2 rounded mb-4">
                Test Booking Insert
            </button>
            <div className="bg-gray-100 p-4 rounded h-64 overflow-auto font-mono text-sm">
                {logs.map((L, i) => <div key={i}>{L}</div>)}
            </div>
        </div>
    );
}
