'use client';

import { useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';

const CACHE_KEY = 'cached_user_data';

/**
 * Hook to prefetch user address data in the background.
 * Call this early in the delivery flow to have data ready when checkout opens.
 */
export function useAddressPrefetch() {
    const fetchedRef = useRef(false);

    useEffect(() => {
        // Prevent duplicate fetches during development/Fast Refresh
        if (fetchedRef.current) return;

        const prefetchAddresses = async () => {
            try {
                // Check cache first before even calling auth
                const cachedData = localStorage.getItem(CACHE_KEY);
                if (cachedData) {
                    try {
                        const parsed = JSON.parse(cachedData);
                        // If cache has addresses, skip fetch entirely
                        if (parsed.id && parsed.addresses?.length > 0) {
                            return;
                        }
                    } catch (e) {
                        // Invalid cache, continue to fetch
                    }
                }

                const { data: { user } } = await supabase.auth.getUser();

                if (!user) return;

                // Mark as fetched to prevent duplicates
                fetchedRef.current = true;

                // Fetch fresh user data including addresses
                const { data: userData, error } = await supabase
                    .from('users')
                    .select('id, addresses, name, phone')
                    .eq('id', user.id)
                    .maybeSingle();

                if (!error && userData) {
                    localStorage.setItem(CACHE_KEY, JSON.stringify(userData));
                }
            } catch (error) {
                // Silently fail - this is just a prefetch optimization
            }
        };

        prefetchAddresses();
    }, []);
}

/**
 * Utility to prefetch addresses without a hook (can be called imperatively)
 */
export async function prefetchAddresses() {
    try {
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) return null;

        const { data: userData, error } = await supabase
            .from('users')
            .select('id, addresses, name, phone')
            .eq('id', user.id)
            .single();

        if (!error && userData) {
            localStorage.setItem(CACHE_KEY, JSON.stringify(userData));
            return userData;
        }
        return null;
    } catch (error) {
        console.warn('[prefetchAddresses] Failed:', error);
        return null;
    }
}
