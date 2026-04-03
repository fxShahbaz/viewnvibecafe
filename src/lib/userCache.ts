// User Data Cache Utility
// Provides fast, cached access to user profile and addresses

const CACHE_KEYS = {
    USER_PROFILE: 'user_profile_cache',
    USER_ADDRESSES: 'user_addresses_cache',
    CACHE_TIMESTAMP: 'user_cache_timestamp',
};

const CACHE_TTL = 1000 * 60 * 60 * 24; // 24 hours cache validity

interface UserProfile {
    id: string;
    email?: string;
    name?: string;
    phone?: string;
}

interface Address {
    type: string;
    address: string;
    phone?: string;
    name?: string;
    location?: {
        latitude: number;
        longitude: number;
    } | null;
}

interface CachedUserData {
    profile: UserProfile | null;
    addresses: Address[];
    timestamp: number;
}

// Get cached user data
export function getCachedUserData(): CachedUserData | null {
    if (typeof window === 'undefined') return null;

    try {
        const timestamp = localStorage.getItem(CACHE_KEYS.CACHE_TIMESTAMP);
        if (!timestamp) return null;

        const cacheTime = parseInt(timestamp, 10);
        const now = Date.now();

        // Check if cache is still valid
        if (now - cacheTime > CACHE_TTL) {
            clearUserCache();
            return null;
        }

        const profileStr = localStorage.getItem(CACHE_KEYS.USER_PROFILE);
        const addressesStr = localStorage.getItem(CACHE_KEYS.USER_ADDRESSES);

        return {
            profile: profileStr ? JSON.parse(profileStr) : null,
            addresses: addressesStr ? JSON.parse(addressesStr) : [],
            timestamp: cacheTime,
        };
    } catch (error) {
        console.error('Error reading user cache:', error);
        return null;
    }
}

// Set cached user data
export function setCachedUserData(profile: UserProfile | null, addresses: Address[]) {
    if (typeof window === 'undefined') return;

    try {
        const now = Date.now();

        if (profile) {
            localStorage.setItem(CACHE_KEYS.USER_PROFILE, JSON.stringify(profile));
        }
        localStorage.setItem(CACHE_KEYS.USER_ADDRESSES, JSON.stringify(addresses));
        localStorage.setItem(CACHE_KEYS.CACHE_TIMESTAMP, now.toString());
    } catch (error) {
        console.error('Error setting user cache:', error);
    }
}

// Update just the addresses in cache
export function updateCachedAddresses(addresses: Address[]) {
    if (typeof window === 'undefined') return;

    try {
        localStorage.setItem(CACHE_KEYS.USER_ADDRESSES, JSON.stringify(addresses));
        localStorage.setItem(CACHE_KEYS.CACHE_TIMESTAMP, Date.now().toString());
    } catch (error) {
        console.error('Error updating cached addresses:', error);
    }
}

// Update just the profile in cache
export function updateCachedProfile(profile: UserProfile) {
    if (typeof window === 'undefined') return;

    try {
        localStorage.setItem(CACHE_KEYS.USER_PROFILE, JSON.stringify(profile));
        localStorage.setItem(CACHE_KEYS.CACHE_TIMESTAMP, Date.now().toString());
    } catch (error) {
        console.error('Error updating cached profile:', error);
    }
}

// Clear user cache
export function clearUserCache() {
    if (typeof window === 'undefined') return;

    try {
        localStorage.removeItem(CACHE_KEYS.USER_PROFILE);
        localStorage.removeItem(CACHE_KEYS.USER_ADDRESSES);
        localStorage.removeItem(CACHE_KEYS.CACHE_TIMESTAMP);
    } catch (error) {
        console.error('Error clearing user cache:', error);
    }
}

// Check if cache exists and is valid
export function isCacheValid(): boolean {
    if (typeof window === 'undefined') return false;

    try {
        const timestamp = localStorage.getItem(CACHE_KEYS.CACHE_TIMESTAMP);
        if (!timestamp) return false;

        const cacheTime = parseInt(timestamp, 10);
        const now = Date.now();

        return (now - cacheTime) <= CACHE_TTL;
    } catch {
        return false;
    }
}
