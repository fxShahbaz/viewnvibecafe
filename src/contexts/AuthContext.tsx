'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthContextType {
    user: User | null;
    session: Session | null;
    loading: boolean;
    signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
    user: null,
    session: null,
    loading: true,
    signOut: async () => { },
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;

        // onAuthStateChange fires INITIAL_SESSION synchronously on setup
        // This is the most reliable and fastest way to get auth state
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
            if (!mounted) return;

            // Handle all auth events
            if (event === 'INITIAL_SESSION') {
                setSession(newSession);
                setUser(newSession?.user ?? null);
                setLoading(false);
            } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
                setSession(newSession);
                setUser(newSession?.user ?? null);
                setLoading(false);
            } else if (event === 'SIGNED_OUT') {
                setSession(null);
                setUser(null);
                setLoading(false);
            }
        });

        // Fallback: if no event fires within 1000ms, try getSession with timeout
        const fallbackTimeout = setTimeout(async () => {
            if (!mounted) return;

            try {
                // Create a promise causing a timeout rejection
                const timeoutPromise = new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Auth Context check timed out')), 3000)
                );

                // Race the session fetch against the timeout
                const sessionPromise = supabase.auth.getSession();
                const result = await Promise.race([sessionPromise, timeoutPromise]) as any;

                const { data: { session: localSession } } = result;

                if (mounted && loading) {
                    setSession(localSession);
                    setUser(localSession?.user ?? null);
                    setLoading(false);
                }
            } catch (error) {
                console.error("Auth fallback error or timeout:", error);
                if (mounted && loading) {
                    // Stop loading anyway so we don't show white screen
                    setSession(null);
                    setUser(null);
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

    const signOut = async () => {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
        setUser(null);
        setSession(null);
    };

    return (
        <AuthContext.Provider value={{ user, session, loading, signOut }}>
            {children}
        </AuthContext.Provider>
    );
};
