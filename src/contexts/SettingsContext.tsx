'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface WorkingHours {
    open: string;
    close: string;
    isClosed: boolean;
}

export interface RestaurantSettings {
    id: string;
    business_name: string;
    locality: string;
    phone: string;
    whatsapp: string;
    email: string;
    address: string;
    google_maps_link: string;
    google_review_link: string;
    free_delivery_threshold: number;
    delivery_enabled: boolean;
    social_links: {
        instagram: string;
        facebook: string;
        twitter: string;
        linkedin: string;
    };
    working_hours: {
        monday: WorkingHours;
        tuesday: WorkingHours;
        wednesday: WorkingHours;
        thursday: WorkingHours;
        friday: WorkingHours;
        saturday: WorkingHours;
        sunday: WorkingHours;
    };
}

// Default working hours to use as fallback
const defaultWorkingHours = {
    monday: { open: '09:00', close: '22:00', isClosed: false },
    tuesday: { open: '09:00', close: '22:00', isClosed: false },
    wednesday: { open: '09:00', close: '22:00', isClosed: false },
    thursday: { open: '09:00', close: '22:00', isClosed: false },
    friday: { open: '09:00', close: '23:00', isClosed: false },
    saturday: { open: '09:00', close: '23:00', isClosed: false },
    sunday: { open: '09:00', close: '23:00', isClosed: false },
};

interface SettingsContextType {
    settings: RestaurantSettings | null;
    loading: boolean;
    refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider = ({ children }: { children: React.ReactNode }) => {
    const [settings, setSettings] = useState<RestaurantSettings | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchSettings = async () => {
        try {
            console.log('[SettingsContext] Fetching restaurant settings...');

            // Timeout promise
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Settings fetch timed out')), 5000)
            );

            // Database promise
            const dbPromise = supabase
                .from('restaurant_settings')
                .select('*')
                .single();

            // Race them
            const { data, error } = await Promise.race([dbPromise, timeoutPromise]) as any;

            if (error) {
                // If no settings exist yet, don't throw, just allow null
                if (error.code !== 'PGRST116') {
                    console.error('[SettingsContext] Error fetching settings:', error);
                } else {
                    console.log('[SettingsContext] No settings found in database (PGRST116 - no rows)');
                }
            }

            if (data) {
                console.log('[SettingsContext] Settings loaded:', data);
                // Merge with default working hours in case some days are missing
                const mergedSettings = {
                    ...data,
                    working_hours: {
                        ...defaultWorkingHours,
                        ...(data.working_hours || {})
                    }
                };
                console.log('[SettingsContext] Merged settings with fallback hours:', mergedSettings);
                setSettings(mergedSettings);
            } else {
                console.log('[SettingsContext] No data returned, using defaults');
            }
        } catch (error) {
            console.error('[SettingsContext] Error in fetchSettings:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSettings();
    }, []);

    return (
        <SettingsContext.Provider value={{ settings, loading, refreshSettings: fetchSettings }}>
            {children}
        </SettingsContext.Provider>
    );
};

export const useSettings = () => {
    const context = useContext(SettingsContext);
    if (context === undefined) {
        throw new Error('useSettings must be used within a SettingsProvider');
    }
    return context;
};
