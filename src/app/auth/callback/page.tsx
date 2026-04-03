'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Loader2 } from 'lucide-react';

export default function AuthCallbackPage() {
    const router = useRouter();

    useEffect(() => {
        // Get the stored redirect URL or default to home page
        const getRedirectUrl = () => {
            const storedUrl = sessionStorage.getItem('auth_redirect_url');
            sessionStorage.removeItem('auth_redirect_url'); // Clean up

            // If no stored URL, or if it's an auth-related page, redirect to home
            if (!storedUrl || storedUrl.includes('/auth') || storedUrl.includes('/dashboard/login')) {
                return '/';
            }
            return storedUrl;
        };

        // The supabase client is configured to detectSessionInUrl: true
        // so it automatically parses the URL hash/query for the code/token
        // and persists the session to localStorage.

        // We listen for the SIGNED_IN event which fires after successful exchange
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'SIGNED_IN' && session) {
                // Successful login, redirect back to original page
                // We use replace to prevent going back to the callback page
                const redirectUrl = getRedirectUrl();
                router.replace(redirectUrl);
            }
        });

        // Fallback: Check if session is already active (if event fired before we listened)
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) {
                const redirectUrl = getRedirectUrl();
                router.replace(redirectUrl);
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, [router]);

    return (
        <div className="min-h-screen bg-senoa-cream flex flex-col items-center justify-center">
            <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-8 w-8 text-senoa-green animate-spin" />
                <p className="text-senoa-text font-medium animate-pulse">Completing login...</p>
            </div>
        </div>
    );
}
