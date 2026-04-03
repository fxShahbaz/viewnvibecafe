
'use client';

import { createContext, useState, useEffect, useMemo, ReactNode, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { CartItem } from '@/types';
import { useQuery, useQueryClient } from '@tanstack/react-query';

interface FilterState {
    popular: boolean;
    mustTry: boolean;
    veg: boolean;
    nonVeg: boolean;
}

interface MenuCategory {
    id: string;
    title: string;
    items: any[];
}

interface MenuContextType {
    menuData: any[];
    isLoading: boolean;
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    appliedFilters: FilterState;
    setAppliedFilters: (filters: FilterState) => void;
    cart: CartItem[];
    updateCart: (cart: CartItem[]) => void;
    filteredMenuData: any[];
}

export const MenuContext = createContext<MenuContextType | undefined>(undefined);

export function MenuProvider({ children }: { children: ReactNode }) {
    const [menuData, setMenuData] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [appliedFilters, setAppliedFilters] = useState<FilterState>({
        popular: false,
        mustTry: false,
        veg: false,
        nonVeg: false,
    });
    const [cart, setCart] = useState<CartItem[]>([]);

    // Function to update cart state and persist to localStorage
    const updateCart = useCallback((newCart: CartItem[]) => {
        const filteredCart = newCart.filter(item => item.quantity > 0);
        setCart(filteredCart);
        try {
            // This can fail in private browsing or if storage is full
            localStorage.setItem('cart', JSON.stringify(filteredCart));
        } catch (error) {
            console.error("Failed to save cart to localStorage:", error);
        }
    }, []);

    const queryClient = useQueryClient();

    // Strategy: Stale-While-Revalidate with React Query
    // 1. Initial Data: Load from localStorage if available
    const initialData = useMemo(() => {
        if (typeof window === 'undefined') return [];
        const cached = localStorage.getItem('menuData');
        if (cached) {
            try {
                return JSON.parse(cached);
            } catch (e) {
                console.error("[MenuContext] Failed to parse cached menu:", e);
            }
        }
        return [];
    }, []);

    const { data: fetchedMenuData = [], isLoading: isQueryLoading, isFetching, isError } = useQuery({
        queryKey: ['menu'],
        queryFn: async () => {
            console.log('[MenuContext] Fetching fresh menu data from Supabase...');
            const start = performance.now();
            const { data, error } = await supabase
                .from('menu')
                .select('*')
                .order('title', { ascending: true });

            if (error) {
                console.error('[MenuContext] Supabase fetch error:', error);
                throw error;
            }
            console.log(`[MenuContext] Fetch completed in ${(performance.now() - start).toFixed(2)}ms`, data?.length);

            const baseCategories = (data || []).map(item => ({
                id: item.id,
                title: item.title,
                items: item.items || []
            })) as MenuCategory[];

            // Tags (popular, mustTry, isNew) are displayed as badges on items, 
            // not as separate category sections
            return baseCategories;
        },
        initialData: initialData.length > 0 ? initialData : undefined,
        staleTime: 60 * 1000 * 5, // 5 minutes
    });

    // Update local state when data changes
    useEffect(() => {
        if (fetchedMenuData.length > 0) {
            setMenuData(fetchedMenuData);
            localStorage.setItem('menuData', JSON.stringify(fetchedMenuData));
        }

        // Always resolve loading when query is no longer loading
        if (!isQueryLoading) {
            setIsLoading(false);
        }
    }, [fetchedMenuData, isQueryLoading]);

    // If we have initial data from cache, set loading false immediately
    useEffect(() => {
        if (initialData.length > 0) {
            setMenuData(initialData);
            setIsLoading(false);
        }
    }, [initialData]);

    useEffect(() => {
        const channel = supabase
            .channel('public:menu')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'menu' }, (payload) => {
                console.log('[MenuContext] Realtime menu change detected:', payload);
                queryClient.invalidateQueries({ queryKey: ['menu'] });
            })
            .subscribe();

        // Initial load for cart/filters
        try {
            const storedCart = localStorage.getItem('cart');
            if (storedCart) {
                setCart(JSON.parse(storedCart));
            }
            const savedFilters = localStorage.getItem('menuFilters');
            if (savedFilters) {
                setAppliedFilters(JSON.parse(savedFilters));
            }
        } catch (error) {
            console.error("Failed to load data from localStorage:", error);
        }

        const handleStorageChange = (event: StorageEvent) => {
            if (event.key === 'cart') {
                const newCart = event.newValue ? JSON.parse(event.newValue) : [];
                setCart(newCart);
            }
            if (event.key === 'menuFilters') {
                const newFilters = event.newValue ? JSON.parse(event.newValue) : { popular: false, mustTry: false, veg: false, nonVeg: false };
                setAppliedFilters(newFilters);
            }
        };

        window.addEventListener('storage', handleStorageChange);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
            supabase.removeChannel(channel);
        };
    }, [queryClient]);

    const filteredMenuData = useMemo(() => menuData.map(category => ({
        ...category,
        items: category.items.filter(item => {
            const searchMatch = (item.name || '').toLowerCase().includes(searchQuery.toLowerCase());
            if (!searchMatch) return false;

            const { popular, mustTry, veg, nonVeg } = appliedFilters;

            // Robust boolean checks (handle string 'true'/'false' from JSONB if needed)
            const itemIsVeg = item.isVeg === true || item.isVeg === 'true';
            const itemIsPopular = item.popular === true || item.popular === 'true';
            const itemIsMustTry = item.mustTry === true || item.mustTry === 'true';

            if (popular && !itemIsPopular) return false;
            if (mustTry && !itemIsMustTry) return false;
            if (veg && !itemIsVeg) return false;
            if (nonVeg && itemIsVeg) return false;

            return true;
        })
    })).filter(category => category.items.length > 0), [menuData, searchQuery, appliedFilters]);

    const value = {
        menuData,
        isLoading,
        searchQuery,
        setSearchQuery,
        appliedFilters,
        setAppliedFilters,
        cart,
        updateCart,
        filteredMenuData
    };

    return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}
