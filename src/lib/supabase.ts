// Supabase Client Configuration
import { createClient, RealtimeChannel } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Create a single supabase client for the entire app with optimized settings
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'viewnvibe-auth',
        storage: typeof window !== 'undefined' ? window.localStorage : undefined,
        flowType: 'pkce',
    },
    global: {
        headers: {
            'X-Client-Info': 'viewnvibe-web',
        },
    },
    realtime: {
        params: {
            eventsPerSecond: 10,
        },
    },
    db: {
        schema: 'public',
    },
});

// Helper function to fetch with retry logic
export async function fetchWithRetry<T>(
    fetchFn: () => Promise<{ data: T | null; error: any }>,
    maxRetries = 3,
    delay = 1000
): Promise<{ data: T | null; error: any }> {
    let lastError: any;

    for (let i = 0; i < maxRetries; i++) {
        try {
            const result = await fetchFn();
            if (!result.error) {
                return result;
            }
            lastError = result.error;

            // Don't retry on certain errors
            if (result.error.code === 'PGRST116' || // No rows found
                result.error.code === '42501' ||   // Permission denied
                result.error.code === '23505') {   // Unique violation
                return result;
            }
        } catch (err) {
            lastError = err;
        }

        // Wait before retrying (with exponential backoff)
        if (i < maxRetries - 1) {
            await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
        }
    }

    return { data: null, error: lastError };
}

// Database reference (for compatibility with old code patterns)
export const db = supabase;

// Auth reference (for compatibility with old code patterns)
export const auth = {
    signOut: async () => {
        const { error } = await supabase.auth.signOut({ scope: 'local' });
        if (error && error.message !== 'Auth session missing!') throw error;
    },
    currentUser: async () => {
        const { data: { user } } = await supabase.auth.getUser();
        return user;
    },
    onAuthStateChange: (callback: (user: any) => void) => {
        return supabase.auth.onAuthStateChange((event, session) => {
            callback(session?.user ?? null);
        });
    }
};

// Helper function to generate a readable order ID like #DDMMSS
export const generateReadableOrderId = async (): Promise<string> => {
    const date = new Date();
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const yyyymmdd = `${date.getFullYear()}${month}${day}`;

    // Helper timeout promise
    const timeout = (ms: number) => new Promise((_, reject) => setTimeout(() => reject(new Error('Operation timed out')), ms));

    try {
        // First, try to get the current counter with a 5s timeout
        const fetchPromise = supabase
            .from('counters')
            .select('count')
            .eq('id', yyyymmdd)
            .single();

        const response: any = await Promise.race([fetchPromise, timeout(5000)]);
        const { data: existingCounter, error: fetchError } = response;

        if (fetchError && fetchError.code !== 'PGRST116') {
            // PGRST116 = "No rows found" which is expected for new days
            throw fetchError;
        }

        if (existingCounter) {
            // Counter exists, increment it
            const newCount = existingCounter.count + 1;
            const updatePromise = supabase
                .from('counters')
                .update({ count: newCount })
                .eq('id', yyyymmdd);

            const { error: updateError }: any = await Promise.race([updatePromise, timeout(5000)]);

            if (updateError) throw updateError;
            return `${day}${month}${String(newCount).padStart(2, '0')}`;
        } else {
            // Counter doesn't exist, create it
            const insertPromise = supabase
                .from('counters')
                .insert({ id: yyyymmdd, count: 1 });

            const { error: insertError }: any = await Promise.race([insertPromise, timeout(5000)]);

            if (insertError) throw insertError;
            return `${day}${month}01`;
        }
    } catch (e) {
        console.error("Counter operation failed or timed out: ", e);
        // Fallback to a random number if operation fails
        const randomFallback = Math.floor(Math.random() * 10000); // Increased range
        return `${day}${month}${String(randomFallback).padStart(4, '0')}`;
    }
};

// Auth helper functions
export const signInWithEmail = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });
    if (error) throw error;
    return data;
};

export const signUpWithEmail = async (email: string, password: string, displayName?: string) => {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                display_name: displayName,
                name: displayName,
            }
        }
    });
    if (error) throw error;
    return data;
};

export const signOut = async () => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error && error.message !== 'Auth session missing!') throw error;
};

export const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
};

export const updateUserProfile = async (updates: { display_name?: string; avatar_url?: string }) => {
    const { data, error } = await supabase.auth.updateUser({
        data: updates
    });
    if (error) throw error;
    return data;
};

export const getCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
};

export const getSession = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session;
};

export const onAuthStateChange = (callback: (user: any) => void) => {
    return supabase.auth.onAuthStateChange((event, session) => {
        callback(session?.user ?? null);
    });
};

// Helper types for Supabase to match Firebase Timestamp-like behavior
export class Timestamp {
    private date: Date;

    constructor(seconds?: number, nanoseconds?: number) {
        if (seconds !== undefined) {
            this.date = new Date(seconds * 1000 + (nanoseconds || 0) / 1000000);
        } else {
            this.date = new Date();
        }
    }

    static now(): Timestamp {
        return new Timestamp(Date.now() / 1000);
    }

    static fromDate(date: Date): Timestamp {
        return new Timestamp(date.getTime() / 1000);
    }

    toDate(): Date {
        return this.date;
    }

    toMillis(): number {
        return this.date.getTime();
    }

    toISOString(): string {
        return this.date.toISOString();
    }
}

// Helper to convert Supabase date strings to Timestamp-like objects
export const toTimestamp = (dateString: string | Date | null): Timestamp | null => {
    if (!dateString) return null;
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    return Timestamp.fromDate(date);
};

// Real-time subscription helper
export const subscribeToTable = (
    tableName: string,
    callback: (payload: any) => void,
    filter?: { column: string; value: any }
): RealtimeChannel => {
    let channel = supabase
        .channel(`${tableName}-changes`)
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: tableName,
                ...(filter ? { filter: `${filter.column}=eq.${filter.value}` } : {})
            },
            (payload) => callback(payload)
        )
        .subscribe();

    return channel;
};

// Type definitions for real-time payload (for reference when using Supabase realtime)
export interface RealtimePayload<T = any> {
    eventType: 'INSERT' | 'UPDATE' | 'DELETE';
    new: T | null;
    old: T | null;
    schema: string;
    table: string;
    commit_timestamp: string;
}

// Export type for User
export type User = {
    id: string;
    email?: string;
    user_metadata?: {
        display_name?: string;
        name?: string;
        avatar_url?: string;
    };
};
