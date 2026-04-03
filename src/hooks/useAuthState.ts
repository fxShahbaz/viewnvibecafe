'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import type { User, Session } from '@supabase/supabase-js';

// Custom hook for Supabase auth state management with better session persistence
export function useAuthState(): [User | null, boolean, Error | null] {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        let mounted = true;

        // onAuthStateChange fires INITIAL_SESSION immediately on mount
        // This is the most reliable way to get auth state
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (event, session) => {
                if (!mounted) return;

                // Handle all auth events
                if (event === 'INITIAL_SESSION') {
                    // First event on page load - set user from session
                    setUser(session?.user ?? null);
                    setLoading(false);
                } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
                    setUser(session?.user ?? null);
                    setLoading(false);
                } else if (event === 'SIGNED_OUT') {
                    setUser(null);
                    setLoading(false);
                }
            }
        );

        // Fallback: if INITIAL_SESSION doesn't fire within 1 second, check manually
        const fallbackTimeout = setTimeout(async () => {
            if (!mounted) return;

            try {
                // Create a promise causing a timeout rejection
                const timeoutPromise = new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Auth check timed out')), 3000)
                );

                // Race the session fetch against the timeout
                const sessionPromise = supabase.auth.getSession();
                const result = await Promise.race([sessionPromise, timeoutPromise]) as any;

                const { data: { session } } = result;

                if (mounted && loading) {
                    setUser(session?.user ?? null);
                    setLoading(false);
                }
            } catch (err) {
                console.warn("Auth check fallback error or timeout:", err);
                if (mounted && loading) {
                    // Even on error/timeout, we must stop loading to show something (e.g. login screen)
                    // If we timeout, likely we don't have a session or network is bad.
                    // Defaulting to null user so the app can render "AccessDenied" or Login.
                    setUser(null);
                    setError(err as Error);
                    setLoading(false);
                }
            }
        }, 1000);

        return () => {
            mounted = false;
            clearTimeout(fallbackTimeout);
            subscription.unsubscribe();
        };
    }, []);

    return [user, loading, error];
}

// Export types for convenience
export type { User, Session };

