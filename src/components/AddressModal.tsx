
'use client';

import { useState, useEffect, useRef } from 'react';
import { X, Home, Briefcase, LocateFixed, Loader2, User, Phone, MapPin } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useDisableScroll } from '@/hooks/useDisableScroll';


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

interface AddressModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAddressSelect: (address: Address) => void;
    onAddressSave?: (address: Address) => void;
    addressToEdit?: Address | null;
}

interface SupabaseUser {
    id: string;
    email?: string;
    user_metadata?: {
        display_name?: string;
        name?: string;
        phone?: string;
    };
}

export function AddressModal({ isOpen, onClose, onAddressSelect, onAddressSave, addressToEdit = null }: AddressModalProps) {
    useDisableScroll(isOpen);
    const [user, setUser] = useState<SupabaseUser | null>(null);
    const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
    const [view, setView] = useState('select'); // 'select' or 'add'
    const [newAddress, setNewAddress] = useState({ name: '', line1: '', line2: '', landmark: '', type: 'Home', phone: '' });
    const [isFetchingLocation, setIsFetchingLocation] = useState(false);
    const [currentLocation, setCurrentLocation] = useState<{ latitude: number, longitude: number } | null>(null);
    const [isLoadingAuth, setIsLoadingAuth] = useState(true);
    const [addressBlink, setAddressBlink] = useState(false);
    const locationFetchedRef = useRef(false);
    const nameInputRef = useRef<HTMLInputElement>(null);

    // Location caching for instant repeat fetches
    const LOCATION_CACHE_KEY = 'last_known_location';
    const LOCATION_CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

    useEffect(() => {
        const CACHE_KEY = 'cached_user_data';

        const setupModal = async () => {
            try {
                if (!isOpen) {
                    // Reset form and ref when modal closes
                    setView('select');
                    setNewAddress({ name: '', line1: '', line2: '', landmark: '', type: 'Home', phone: '' });
                    setCurrentLocation(null);
                    locationFetchedRef.current = false;
                    setIsLoadingAuth(true);
                    return;
                }

                if (addressToEdit) {
                    const parts = addressToEdit.address.split(', ');
                    const line1 = parts.slice(0, 2).join(', ');
                    const line2 = parts.length > 2 ? parts.slice(2).join(', ').replace(/, near .*$/, '') : '';
                    const landmarkMatch = addressToEdit.address.match(/, near (.*)$/);
                    const landmark = landmarkMatch ? landmarkMatch[1] : '';

                    setNewAddress({
                        name: addressToEdit.name || '',
                        phone: addressToEdit.phone?.replace(/^91/, '') || '',
                        type: addressToEdit.type || 'Home',
                        line1: line1,
                        line2: line2,
                        landmark: landmark
                    });
                    setCurrentLocation(addressToEdit.location || null);
                    setView('add');
                    setIsLoadingAuth(false);
                    return;
                }

                // CACHE-FIRST STRATEGY: Check cache BEFORE calling auth
                const cachedData = localStorage.getItem(CACHE_KEY);
                if (cachedData) {
                    try {
                        const parsed = JSON.parse(cachedData);
                        if (parsed.id && parsed.addresses && parsed.addresses.length > 0) {
                            // We have valid cached data - show it immediately!
                            setSavedAddresses(parsed.addresses);
                            setView('select');
                            setNewAddress(prev => ({
                                ...prev,
                                name: parsed.name || '',
                                phone: parsed.phone?.replace(/^91/, '') || ''
                            }));
                            setIsLoadingAuth(false); // Stop loading immediately

                            // Background validation: verify cache ownership asynchronously
                            supabase.auth.getUser().then(({ data: { user: currentUser } }) => {
                                if (currentUser) {
                                    setUser(currentUser);
                                    if (parsed.id !== currentUser.id) {
                                        // Cache is for different user - clear and refetch
                                        localStorage.removeItem(CACHE_KEY);
                                        fetchUserAddresses(currentUser.id);
                                    }
                                }
                            });
                            return;
                        }
                    } catch (e) {
                        console.error('Cache parse error:', e);
                        localStorage.removeItem(CACHE_KEY);
                    }
                }

                // Check for guest address in localStorage
                const guestAddress = localStorage.getItem('guestAddress');
                if (guestAddress) {
                    try {
                        setSavedAddresses([JSON.parse(guestAddress)]);
                        setView('select');
                        setIsLoadingAuth(false);

                        // Verify auth status in background
                        supabase.auth.getUser().then(({ data: { user: currentUser } }) => {
                            if (currentUser) {
                                setUser(currentUser);
                                // User is logged in but we showed guest address - fetch their real addresses
                                fetchUserAddresses(currentUser.id);
                            } else {
                                setUser(null);
                            }
                        });
                        return;
                    } catch (e) {
                        console.error('Guest address parse error:', e);
                    }
                }

                // NO CACHE: Must fetch from auth + database
                const { data: { user: currentUser } } = await supabase.auth.getUser();

                if (currentUser) {
                    setUser(currentUser);
                    await fetchUserAddresses(currentUser.id);
                } else {
                    setUser(null);
                    setSavedAddresses([]);
                    setView('add');
                    if (!locationFetchedRef.current) {
                        handleUseCurrentLocation(true);
                    }
                }
            } catch (error) {
                console.error("Error in setupModal:", error);
                setUser(null);
                setSavedAddresses([]);
            } finally {
                if (isOpen) {
                    setIsLoadingAuth(false);
                }
            }
        };

        // Helper function to fetch user addresses
        const fetchUserAddresses = async (userId: string) => {
            try {
                const { data: userData, error } = await supabase
                    .from('users')
                    .select('id, addresses, name, phone')
                    .eq('id', userId)
                    .maybeSingle();

                if (!error && userData) {
                    localStorage.setItem(CACHE_KEY, JSON.stringify(userData));

                    if (userData.addresses && userData.addresses.length > 0) {
                        setSavedAddresses(userData.addresses);
                        setView('select');
                    } else {
                        setSavedAddresses([]);
                        setView('select');
                    }
                    setNewAddress(prev => ({
                        ...prev,
                        name: userData.name || '',
                        phone: userData.phone?.replace(/^91/, '') || ''
                    }));
                } else {
                    // User not in users table yet - show empty
                    setSavedAddresses([]);
                    setView('select');
                }
            } catch (e) {
                console.warn('[AddressModal] fetchUserAddresses error:', e);
                setSavedAddresses([]);
            }
        };

        // Add timeout to prevent infinite loading
        const timeoutId = setTimeout(() => {
            setIsLoadingAuth(false);
        }, 5000);

        setupModal().finally(() => {
            clearTimeout(timeoutId);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
                if (session?.user) {
                    setUser(session.user);
                    try {
                        const { data: userData, error } = await supabase
                            .from('users')
                            .select('id, addresses, name, phone')
                            .eq('id', session.user.id)
                            .maybeSingle();

                        if (!error && userData) {
                            localStorage.setItem(CACHE_KEY, JSON.stringify(userData));
                            if (userData.addresses) {
                                setSavedAddresses(userData.addresses);
                            } else {
                                setSavedAddresses([]);
                            }
                        }
                    } catch (e) {
                        // Silently fail
                    }
                }
            } else if (event === 'SIGNED_OUT') {
                setUser(null);
                localStorage.removeItem(CACHE_KEY);
                const localAddress = localStorage.getItem('guestAddress');
                if (localAddress) {
                    setSavedAddresses([JSON.parse(localAddress)]);
                } else {
                    setSavedAddresses([]);
                }
            }
        });

        return () => subscription.unsubscribe();
    }, [isOpen, addressToEdit]);

    // Real-time subscription for address updates
    useEffect(() => {
        if (!user) return;

        const channel = supabase
            .channel(`address_updates:${user.id}`)
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'users',
                    filter: `id=eq.${user.id}`
                },
                (payload) => {
                    const newData = payload.new as any;
                    if (newData && newData.addresses) {
                        setSavedAddresses(newData.addresses);

                        // Update cache to keep it in sync
                        const cachedData = localStorage.getItem('cached_user_data');
                        if (cachedData) {
                            try {
                                const parsed = JSON.parse(cachedData);
                                parsed.addresses = newData.addresses;
                                localStorage.setItem('cached_user_data', JSON.stringify(parsed));
                            } catch (e) {
                                console.error('[AddressModal] Error updating cache:', e);
                            }
                        }
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user]);

    useEffect(() => {
        if (view === 'add' && !isLoadingAuth) {
            setTimeout(() => nameInputRef.current?.focus(), 100);
        }
    }, [view, isLoadingAuth]);

    const handleUseCurrentLocation = (autoFetch = false) => {
        if (autoFetch && locationFetchedRef.current) return;

        // Only use cache for automatic fetches, not manual clicks
        if (autoFetch) {
            try {
                const cached = sessionStorage.getItem(LOCATION_CACHE_KEY);
                if (cached) {
                    const { location, address, timestamp } = JSON.parse(cached);
                    if (Date.now() - timestamp < LOCATION_CACHE_DURATION) {
                        setCurrentLocation(location);
                        if (address) {
                            setNewAddress(prev => ({
                                ...prev,
                                line1: address.line1 || prev.line1,
                                line2: address.line2 || prev.line2,
                                landmark: address.landmark || prev.landmark
                            }));
                        }
                        locationFetchedRef.current = true;
                        return;
                    }
                }
            } catch (e) {
                console.error('Cache read error:', e);
            }
        }

        // Always do a live fetch (manual click always reaches here)
        const animationStart = Date.now();
        const MIN_ANIMATION_MS = 1000;
        setIsFetchingLocation(true);
        if (!navigator.geolocation) {
            if (!autoFetch) alert('Geolocation is not supported by your browser');
            setIsFetchingLocation(false);
            return;
        }

        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords;
            setCurrentLocation({ latitude, longitude });
            locationFetchedRef.current = true;

            try {
                const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
                const data = await response.json();

                if (data && data.address) {
                    const features = [];
                    if (data.address.house_number) features.push(data.address.house_number);
                    if (data.address.building) features.push(data.address.building);
                    if (data.address.road) features.push(data.address.road);

                    const areaFeatures = [];
                    if (data.address.suburb) areaFeatures.push(data.address.suburb);
                    if (data.address.city_district) areaFeatures.push(data.address.city_district);
                    if (data.address.city) areaFeatures.push(data.address.city);

                    const line1 = features.length > 0 ? features.join(', ') : '';
                    const line2 = areaFeatures.length > 0 ? areaFeatures.join(', ') : data.display_name.split(',').slice(0, 3).join(',');
                    const landmark = data.address.landmark || '';

                    const addressData = {
                        line1: line1,
                        line2: line2,
                        landmark: landmark
                    };

                    // Wait for minimum animation time before updating UI
                    const elapsed = Date.now() - animationStart;
                    const remaining = Math.max(0, MIN_ANIMATION_MS - elapsed);
                    await new Promise(resolve => setTimeout(resolve, remaining));

                    setNewAddress(prev => ({
                        ...prev,
                        line1: line1 || prev.line1,
                        line2: line2 || prev.line2,
                        landmark: landmark || prev.landmark
                    }));

                    // Blink the address fields to indicate update
                    setAddressBlink(true);
                    setTimeout(() => setAddressBlink(false), 1500);

                    // Save to cache for next time
                    try {
                        sessionStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify({
                            location: { latitude, longitude },
                            address: addressData,
                            timestamp: Date.now()
                        }));
                    } catch (e) {
                        console.error('Cache save error:', e);
                    }
                }
            } catch (error) {
                console.error("Error reverse geocoding:", error);
            } finally {
                setIsFetchingLocation(false);
            }
        }, (error) => {
            console.error("Error getting location:", error);
            if (!autoFetch) alert('Unable to retrieve your location.');
            const elapsed = Date.now() - animationStart;
            const remaining = Math.max(0, MIN_ANIMATION_MS - elapsed);
            setTimeout(() => setIsFetchingLocation(false), remaining);
        }, {
            enableHighAccuracy: false,  // Faster - uses WiFi/network positioning
            timeout: 8000,               // 8 second timeout
            maximumAge: 300000           // Accept position up to 5 minutes old
        });
    };

    const handleSaveAddress = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!/^\d{10}$/.test(newAddress.phone)) {
            alert('Please enter a valid 10-digit phone number.');
            return;
        }

        const fullAddress = `${newAddress.line1}, ${newAddress.line2}${newAddress.landmark ? `, near ${newAddress.landmark}` : ''}`;
        const finalAddressObject: Address = {
            type: newAddress.type,
            address: fullAddress,
            phone: `91${newAddress.phone}`,
            name: newAddress.name,
            location: currentLocation
        };

        if (user) {
            if (onAddressSave) {
                onAddressSave(finalAddressObject);
            } else {
                try {
                    const { data: userData } = await supabase
                        .from('users')
                        .select('addresses')
                        .eq('id', user.id)
                        .maybeSingle();

                    const currentAddresses = userData?.addresses || [];
                    const updatedAddresses = [...currentAddresses, finalAddressObject];

                    await supabase
                        .from('users')
                        .upsert({
                            id: user.id,
                            addresses: updatedAddresses
                        });

                    onAddressSelect(finalAddressObject);
                } catch (error) {
                    console.error('[AddressModal] Error saving address:', error);
                }
            }
        } else {
            localStorage.setItem('guestAddress', JSON.stringify(finalAddressObject));
            setSavedAddresses([finalAddressObject]);
            onAddressSelect(finalAddressObject);
        }

        if (!onAddressSave) {
            onClose();
        }

        setView('select');
        setNewAddress({ name: user?.user_metadata?.display_name || '', line1: '', line2: '', landmark: '', type: 'Home', phone: '' });
        setCurrentLocation(null);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-[120] flex flex-col justify-end md:items-center md:justify-center p-0 md:p-4">
            <div className="bg-white rounded-t-[2rem] rounded-b-none md:rounded-3xl shadow-2xl w-full md:max-w-[400px] max-h-[90vh] md:max-h-[85vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 fade-in duration-300 md:duration-200" onClick={(e) => e.stopPropagation()}>

                {/* Mobile Drag Handle */}
                <div className="w-full flex justify-center pt-3 pb-2 md:hidden bg-white" onClick={onClose}>
                    <div className="w-10 h-1 bg-gray-200 rounded-full" />
                </div>

                {/* Header */}
                <header className="px-5 pb-2 pt-4 bg-white flex justify-between items-center z-10 shrink-0">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900 tracking-tight leading-none">
                            {view === 'select' ? 'Select Location' : (addressToEdit ? 'Edit Address' : 'New Address')}
                        </h2>
                        {view === 'select' && <p className="text-[11px] text-gray-400 mt-0.5 font-medium">Where should we deliver?</p>}
                    </div>
                    <button onClick={onClose} className="p-2 -mr-2 text-gray-400 hover:text-gray-900 hover:bg-gray-50 rounded-full transition-colors">
                        <X size={20} />
                    </button>
                </header>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto px-5 pb-6 custom-scrollbar">
                    {isLoadingAuth ? (
                        <div className="flex flex-col items-center justify-center py-20 h-full">
                            <Loader2 className="h-6 w-6 animate-spin text-gray-300 mb-2" />
                            <p className="text-gray-400 text-xs font-medium">Loading addresses...</p>
                        </div>
                    ) : (
                        <>
                            {view === 'select' ? (
                                <div className="space-y-3 pt-1">
                                    {savedAddresses.length > 0 ? savedAddresses.map((addr, index) => (
                                        <div key={index} onClick={() => onAddressSelect(addr)} className="bg-white rounded-xl border border-gray-100 p-3 cursor-pointer hover:border-gray-900/20 hover:bg-gray-50/50 transition-all group active:scale-[0.99]">
                                            <div className="flex gap-3 items-start">
                                                <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-0.5 ${addr.type === 'Home' ? 'bg-orange-50 text-orange-600' : 'bg-blue-50 text-blue-600'}`}>
                                                    {addr.type === 'Home' ? <Home size={14} strokeWidth={2} /> : <Briefcase size={14} strokeWidth={2} />}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex justify-between items-center mb-0.5">
                                                        <span className="font-semibold text-gray-900 text-sm">{addr.type}</span>
                                                        {index === 0 && <span className="text-[9px] text-emerald-600 font-medium bg-emerald-50 px-1.5 py-0.5 rounded-full uppercase tracking-wider">Selected</span>}
                                                    </div>
                                                    <p className="text-xs text-gray-500 font-medium mb-0.5 truncate">{addr.name}</p>
                                                    <p className="text-[11px] text-gray-400 leading-relaxed line-clamp-2">{addr.address}</p>
                                                </div>
                                            </div>
                                        </div>
                                    )) : (
                                        <div className="text-center py-12 flex flex-col items-center justify-center bg-gray-50/30 rounded-2xl border border-dashed border-gray-200">
                                            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mb-3 shadow-sm border border-gray-50">
                                                <MapPin className="h-5 w-5 text-gray-400" />
                                            </div>
                                            <p className="text-gray-900 font-semibold text-sm">No saved locations</p>
                                            <p className="text-[11px] text-gray-400 mt-1 max-w-[180px]">Add a delivery address to proceed</p>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <form id="address-form" onSubmit={handleSaveAddress} className="space-y-4 pt-1">
                                    {isFetchingLocation ? (
                                        <div className="w-full flex flex-col items-center justify-center bg-blue-50/50 border border-blue-100 rounded-xl py-5 px-4 gap-3 overflow-hidden">
                                            {/* Pulsing radar animation */}
                                            <div className="relative w-14 h-14 flex items-center justify-center">
                                                {/* Expanding rings */}
                                                <span className="absolute inset-0 rounded-full border-2 border-blue-400/40 animate-[locatePing_1.8s_ease-out_infinite]" />
                                                <span className="absolute inset-0 rounded-full border-2 border-blue-400/30 animate-[locatePing_1.8s_ease-out_0.6s_infinite]" />
                                                <span className="absolute inset-0 rounded-full border-2 border-blue-400/20 animate-[locatePing_1.8s_ease-out_1.2s_infinite]" />
                                                {/* Center dot */}
                                                <span className="relative z-10 w-3.5 h-3.5 bg-blue-500 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.5)] animate-pulse" />
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-xs font-semibold text-blue-600">Locating you on map</span>
                                                <span className="flex gap-0.5">
                                                    <span className="w-1 h-1 bg-blue-500 rounded-full animate-[dotBounce_1.2s_ease-in-out_infinite]" />
                                                    <span className="w-1 h-1 bg-blue-500 rounded-full animate-[dotBounce_1.2s_ease-in-out_0.2s_infinite]" />
                                                    <span className="w-1 h-1 bg-blue-500 rounded-full animate-[dotBounce_1.2s_ease-in-out_0.4s_infinite]" />
                                                </span>
                                            </div>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => handleUseCurrentLocation(false)}
                                            className="w-full flex items-center justify-center bg-blue-50/50 border border-blue-100 text-blue-600 font-semibold py-3 px-4 rounded-xl text-xs hover:bg-blue-50 transition gap-2 active:scale-[0.98]"
                                        >
                                            <LocateFixed className="h-3.5 w-3.5" />
                                            <span>Use Current Location</span>
                                        </button>
                                    )}

                                    <div className="space-y-4">
                                        <section>
                                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2.5 block px-1">Contact Details</span>
                                            <div className="space-y-2.5">
                                                <div className="relative">
                                                    <User className="absolute left-3.5 top-3 text-gray-400 h-3.5 w-3.5" />
                                                    <input
                                                        ref={nameInputRef}
                                                        type="text"
                                                        placeholder="Receiver's Name"
                                                        value={newAddress.name}
                                                        onChange={e => setNewAddress({ ...newAddress, name: e.target.value })}
                                                        required
                                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 text-xs font-medium focus:bg-white focus:border-gray-900 focus:ring-1 focus:ring-gray-900 outline-none transition-all placeholder:text-gray-400"
                                                    />
                                                </div>
                                                <div className="relative flex">
                                                    <div className="absolute left-0 top-0 bottom-0 w-10 flex items-center justify-center border-r border-gray-200 text-xs font-semibold text-gray-500 bg-gray-100/50 rounded-l-xl z-10">
                                                        +91
                                                    </div>
                                                    <input
                                                        type="tel"
                                                        placeholder="Phone Number"
                                                        value={newAddress.phone}
                                                        onChange={e => setNewAddress({ ...newAddress, phone: e.target.value })}
                                                        required
                                                        pattern="\d{10}"
                                                        className="flex-1 bg-gray-50 border border-gray-200 rounded-xl pl-12 pr-3 py-2.5 text-xs font-medium focus:bg-white focus:border-gray-900 focus:ring-1 focus:ring-gray-900 outline-none transition-all placeholder:text-gray-400"
                                                    />
                                                </div>
                                            </div>
                                        </section>

                                        <section>
                                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2.5 block px-1">Address Details</span>
                                            <div className="space-y-2.5">
                                                <input
                                                    type="text"
                                                    placeholder="House / Flat / Floor No."
                                                    value={newAddress.line1}
                                                    onChange={e => setNewAddress({ ...newAddress, line1: e.target.value })}
                                                    required
                                                    className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2.5 text-xs font-medium focus:bg-white focus:border-gray-900 focus:ring-1 focus:ring-gray-900 outline-none transition-all placeholder:text-gray-400 ${addressBlink ? 'border-blue-400 bg-blue-50/50 animate-[addressBlink_0.5s_ease-in-out_3]' : 'border-gray-200'}`}
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="Area / Sector / Locality"
                                                    value={newAddress.line2}
                                                    onChange={e => setNewAddress({ ...newAddress, line2: e.target.value })}
                                                    className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2.5 text-xs font-medium focus:bg-white focus:border-gray-900 focus:ring-1 focus:ring-gray-900 outline-none transition-all placeholder:text-gray-400 ${addressBlink ? 'border-blue-400 bg-blue-50/50 animate-[addressBlink_0.5s_ease-in-out_3]' : 'border-gray-200'}`}
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="Nearby Landmark (Optional)"
                                                    value={newAddress.landmark}
                                                    onChange={e => setNewAddress({ ...newAddress, landmark: e.target.value })}
                                                    className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2.5 text-xs font-medium focus:bg-white focus:border-gray-900 focus:ring-1 focus:ring-gray-900 outline-none transition-all placeholder:text-gray-400 ${addressBlink ? 'border-blue-400 bg-blue-50/50 animate-[addressBlink_0.5s_ease-in-out_3]' : 'border-gray-200'}`}
                                                />
                                            </div>
                                        </section>

                                        <section>
                                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2.5 block px-1">Save As</span>
                                            <div className="flex gap-2">
                                                {['Home', 'Work', 'Other'].map((type) => (
                                                    <button
                                                        key={type}
                                                        type="button"
                                                        onClick={() => setNewAddress({ ...newAddress, type })}
                                                        className={`flex-1 py-2.5 rounded-xl text-xs font-semibold transition-all border ${newAddress.type === type
                                                            ? 'bg-gray-900 text-white border-gray-900 shadow-md'
                                                            : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                                                            }`}
                                                    >
                                                        {type}
                                                    </button>
                                                ))}
                                            </div>
                                        </section>
                                    </div>
                                </form>
                            )}
                        </>
                    )}
                </div>

                {/* Sticky Footer Action Bar */}
                {!isLoadingAuth && (
                    <div className="p-4 pt-3 pb-8 md:pb-5 border-t border-gray-50 bg-white sticky bottom-0 z-20 shrink-0 shadow-[0_-4px_10px_rgba(0,0,0,0.01)]">
                        {view === 'select' ? (
                            <button
                                onClick={() => { setView('add'); handleUseCurrentLocation(true); }}
                                className="w-full bg-gray-900 text-white font-bold py-3 rounded-xl text-sm hover:bg-black transition-all shadow-lg shadow-gray-200/50 flex items-center justify-center gap-2 active:scale-[0.98]"
                            >
                                <span className="text-lg leading-none font-light">+</span> Add New Address
                            </button>
                        ) : (
                            <div className="flex gap-3">
                                {(view === 'add' && (user || savedAddresses.length > 0)) &&
                                    <button
                                        type="button"
                                        onClick={() => setView('select')}
                                        className="flex-1 bg-white border border-gray-200 text-gray-700 font-bold py-3.5 rounded-xl text-sm hover:bg-gray-50 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                }
                                <button
                                    type="submit"
                                    form="address-form"
                                    className="flex-1 bg-gray-900 text-white font-bold py-3.5 rounded-xl text-sm hover:bg-black transition-all shadow-lg shadow-gray-200 active:scale-[0.98]"
                                >
                                    Save Address
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
