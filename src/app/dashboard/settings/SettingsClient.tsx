'use client';



import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import {
    Settings, Phone, MessageCircle, Mail, MapPin,
    Globe, Clock, Save, Loader2, Facebook, Instagram, Twitter, Linkedin, Truck, Star
} from 'lucide-react';
import { Toast } from '@/components/Toast';
import { SettingsPageSkeleton } from '@/components/skeletons/SettingsPageSkeleton';

const workingDays = [
    { id: 'monday', label: 'Monday' },
    { id: 'tuesday', label: 'Tuesday' },
    { id: 'wednesday', label: 'Wednesday' },
    { id: 'thursday', label: 'Thursday' },
    { id: 'friday', label: 'Friday' },
    { id: 'saturday', label: 'Saturday' },
    { id: 'sunday', label: 'Sunday' },
];

export default function SettingsPage() {
    const router = useRouter();
    const { user, loading } = useAuth();
    const { refreshSettings } = useSettings();
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [settingsId, setSettingsId] = useState<string | null>(null);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error'; visible: boolean }>({ message: '', type: 'success', visible: false });

    const showToast = (message: string, type: 'success' | 'error') => {
        setToast({ message, type, visible: true });
    };

    const [formData, setFormData] = useState({
        business_name: '',
        locality: '',
        phone: '',
        whatsapp: '',
        email: '',
        address: '',
        google_maps_link: '',
        google_review_link: '',
        free_delivery_threshold: 399,
        delivery_enabled: true,
        social_links: {
            instagram: '',
            facebook: '',
            twitter: '',
            linkedin: ''
        },
        working_hours: {
            monday: { open: '09:00', close: '22:00', isClosed: false },
            tuesday: { open: '09:00', close: '22:00', isClosed: false },
            wednesday: { open: '09:00', close: '22:00', isClosed: false },
            thursday: { open: '09:00', close: '22:00', isClosed: false },
            friday: { open: '09:00', close: '23:00', isClosed: false },
            saturday: { open: '09:00', close: '23:00', isClosed: false },
            sunday: { open: '09:00', close: '23:00', isClosed: false },
        }
    });

    useEffect(() => {
        let isMounted = true;

        // Safety timeout in case things hang
        const safetyTimeout = setTimeout(() => {
            if (isMounted) setIsLoading(false);
        }, 8000);

        if (!loading && !user) {
            router.push('/dashboard/login');
        } else if (!loading && user) {
            fetchSettings();
        }

        return () => {
            isMounted = false;
            clearTimeout(safetyTimeout);
        };
    }, [user, loading, router]);

    const fetchSettings = async () => {
        try {
            const { data, error } = await supabase
                .from('restaurant_settings')
                .select('*')
                .single();

            if (error && error.code !== 'PGRST116') { // PGRST116 is no rows returned
                console.error('Error fetching settings:', error);
                return;
            }

            if (data) {
                setSettingsId(data.id);
                setFormData({
                    business_name: data.business_name || '',
                    locality: data.locality || '',
                    phone: data.phone || '',
                    whatsapp: data.whatsapp || '',
                    email: data.email || '',
                    address: data.address || '',
                    google_maps_link: data.google_maps_link || '',
                    google_review_link: data.google_review_link || '',
                    free_delivery_threshold: data.free_delivery_threshold ?? 399,
                    delivery_enabled: data.delivery_enabled ?? true,
                    social_links: { ...formData.social_links, ...data.social_links },
                    working_hours: { ...formData.working_hours, ...data.working_hours }
                });
            }
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const payload = {
                business_name: formData.business_name,
                locality: formData.locality,
                phone: formData.phone,
                whatsapp: formData.whatsapp,
                email: formData.email,
                address: formData.address,
                google_maps_link: formData.google_maps_link,
                google_review_link: formData.google_review_link,
                free_delivery_threshold: formData.free_delivery_threshold,
                delivery_enabled: formData.delivery_enabled,
                social_links: formData.social_links,
                working_hours: formData.working_hours,
                updated_at: new Date().toISOString()
            };

            let error;
            if (settingsId) {
                const { error: updateError } = await supabase
                    .from('restaurant_settings')
                    .update(payload)
                    .eq('id', settingsId);
                error = updateError;
            } else {
                const { error: insertError } = await supabase
                    .from('restaurant_settings')
                    .insert([payload]);
                error = insertError;
                // Re-fetch to get the new ID
                fetchSettings();
            }

            if (error) {
                console.error('Supabase error:', error);
                throw error;
            }
            await refreshSettings();
            showToast('Settings saved successfully!', 'success');
        } catch (error: any) {
            console.error('Error saving settings:', error);
            showToast(`Failed to save settings: ${error?.message || 'Unknown error'}`, 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const handleWorkingHoursChange = (day: string, field: string, value: any) => {
        setFormData(prev => ({
            ...prev,
            working_hours: {
                ...prev.working_hours,
                [day]: {
                    ...prev.working_hours[day as keyof typeof prev.working_hours],
                    [field]: value
                }
            }
        }));
    };

    if (loading || isLoading) {
        return <SettingsPageSkeleton />;
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            <div className="bg-white border-b sticky top-0 z-20">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center gap-2">
                            <Settings className="h-5 w-5 text-gray-500" />
                            <h1 className="text-lg font-bold text-gray-900">Restaurant Settings</h1>
                        </div>
                        <button
                            onClick={handleSave}
                            disabled={isSaving}
                            className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 disabled:opacity-50 transition-colors text-sm font-semibold"
                        >
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                            Save Changes
                        </button>
                    </div>
                </div>
            </div>

            <main className="container mx-auto p-4 sm:p-6 lg:p-8 max-w-5xl space-y-6">

                {/* Business Information */}
                <section className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                        <Settings className="h-5 w-5 text-gray-500" />
                        <h2 className="font-semibold text-gray-900">Business Information</h2>
                    </div>
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Business Name</label>
                            <input
                                type="text"
                                value={formData.business_name}
                                onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
                                placeholder="View N Vibe Café"
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-gray-900 outline-none transition-all"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Locality</label>
                            <input
                                type="text"
                                value={formData.locality}
                                onChange={(e) => setFormData({ ...formData, locality: e.target.value })}
                                placeholder="McLeod Ganj"
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-gray-900 outline-none transition-all"
                            />
                        </div>
                    </div>
                </section>

                {/* Contact Information */}
                <section className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                        <Phone className="h-5 w-5 text-gray-500" />
                        <h2 className="font-semibold text-gray-900">Contact Information</h2>
                    </div>
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                            <input
                                type="text"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                placeholder="+91 98765 43210"
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-gray-900 outline-none transition-all"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp Number</label>
                            <div className="relative">
                                <MessageCircle className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                <input
                                    type="text"
                                    value={formData.whatsapp}
                                    onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                                    placeholder="+91 98765 43210"
                                    className="w-full pl-10 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-gray-900 outline-none transition-all"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    placeholder="cafe@example.com"
                                    className="w-full pl-10 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-gray-900 outline-none transition-all"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Google Maps Link</label>
                            <div className="relative">
                                <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                <input
                                    type="text"
                                    value={formData.google_maps_link}
                                    onChange={(e) => setFormData({ ...formData, google_maps_link: e.target.value })}
                                    placeholder="https://maps.app.goo.gl/..."
                                    className="w-full pl-10 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-gray-900 outline-none transition-all"
                                />
                            </div>
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Full Address</label>
                            <textarea
                                value={formData.address}
                                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                placeholder="123, Main Street, City, State, Zip"
                                rows={3}
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-gray-900 outline-none transition-all resize-none"
                            />
                        </div>
                    </div>
                </section>

                {/* Delivery Settings */}
                <section className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                        <Truck className="h-5 w-5 text-gray-500" />
                        <h2 className="font-semibold text-gray-900">Delivery Settings</h2>
                    </div>
                    <div className="p-6 space-y-6">
                        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
                            <div>
                                <p className="font-medium text-gray-900">Enable Delivery</p>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    {formData.delivery_enabled
                                        ? 'Customers can place delivery orders directly'
                                        : 'Customers will need WhatsApp confirmation before ordering'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, delivery_enabled: !formData.delivery_enabled })}
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${formData.delivery_enabled ? 'bg-green-500' : 'bg-gray-300'}`}
                            >
                                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${formData.delivery_enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                            </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Free Delivery Threshold (₹)</label>
                                <input
                                    type="number"
                                    value={formData.free_delivery_threshold}
                                    onChange={(e) => setFormData({ ...formData, free_delivery_threshold: parseInt(e.target.value) || 0 })}
                                    placeholder="399"
                                    min="0"
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-gray-900 outline-none transition-all"
                                />
                                <p className="text-xs text-gray-500 mt-1">Orders above this amount get free delivery</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Feedback Settings */}
                <section className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                        <Star className="h-5 w-5 text-gray-500" />
                        <h2 className="font-semibold text-gray-900">Feedback Settings</h2>
                    </div>
                    <div className="p-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Google Review Link</label>
                            <div className="relative">
                                <Star className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                <input
                                    type="text"
                                    value={formData.google_review_link}
                                    onChange={(e) => setFormData({ ...formData, google_review_link: e.target.value })}
                                    placeholder="https://g.page/r/..."
                                    className="w-full pl-10 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-gray-900 outline-none transition-all"
                                />
                            </div>
                            <p className="text-xs text-gray-500 mt-2">
                                Customers who give <span className="font-semibold text-green-600">4-5 star</span> ratings will be redirected to this link to leave a Google review
                            </p>
                        </div>
                    </div>
                </section>

                {/* Social Media Links */}
                <section className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                        <Globe className="h-5 w-5 text-gray-500" />
                        <h2 className="font-semibold text-gray-900">Social Media</h2>
                    </div>
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Instagram</label>
                            <div className="relative">
                                <Instagram className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                <input
                                    type="text"
                                    value={formData.social_links.instagram}
                                    onChange={(e) => setFormData({ ...formData, social_links: { ...formData.social_links, instagram: e.target.value } })}
                                    placeholder="instagram.com/viewnvibe"
                                    className="w-full pl-10 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-gray-900 outline-none transition-all"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Facebook</label>
                            <div className="relative">
                                <Facebook className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                <input
                                    type="text"
                                    value={formData.social_links.facebook}
                                    onChange={(e) => setFormData({ ...formData, social_links: { ...formData.social_links, facebook: e.target.value } })}
                                    placeholder="facebook.com/viewnvibe"
                                    className="w-full pl-10 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-gray-900 outline-none transition-all"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Twitter (X)</label>
                            <div className="relative">
                                <Twitter className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                <input
                                    type="text"
                                    value={formData.social_links.twitter}
                                    onChange={(e) => setFormData({ ...formData, social_links: { ...formData.social_links, twitter: e.target.value } })}
                                    placeholder="twitter.com/viewnvibe"
                                    className="w-full pl-10 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-gray-900 outline-none transition-all"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">LinkedIn</label>
                            <div className="relative">
                                <Linkedin className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                <input
                                    type="text"
                                    value={formData.social_links.linkedin}
                                    onChange={(e) => setFormData({ ...formData, social_links: { ...formData.social_links, linkedin: e.target.value } })}
                                    placeholder="linkedin.com/company/viewnvibe"
                                    className="w-full pl-10 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-gray-900 outline-none transition-all"
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* Working Hours */}
                <section className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                        <Clock className="h-5 w-5 text-gray-500" />
                        <h2 className="font-semibold text-gray-900">Working Hours</h2>
                    </div>
                    <div className="p-6">
                        <div className="space-y-4">
                            {workingDays.map((day) => {
                                const dayData = formData.working_hours[day.id as keyof typeof formData.working_hours];
                                return (
                                    <div key={day.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2 border-b border-gray-50 last:border-0">
                                        <div className="w-32 font-medium text-gray-700">{day.label}</div>
                                        <div className="flex items-center gap-4 flex-1">
                                            <div className="flex items-center gap-2">
                                                <label className="text-xs text-gray-500">Open</label>
                                                <input
                                                    type="time"
                                                    value={dayData.open}
                                                    onChange={(e) => handleWorkingHoursChange(day.id, 'open', e.target.value)}
                                                    disabled={dayData.isClosed}
                                                    className="px-2 py-1 border rounded text-sm disabled:bg-gray-100 disabled:text-gray-400"
                                                />
                                            </div>
                                            <span className="text-gray-400">-</span>
                                            <div className="flex items-center gap-2">
                                                <label className="text-xs text-gray-500">Close</label>
                                                <input
                                                    type="time"
                                                    value={dayData.close}
                                                    onChange={(e) => handleWorkingHoursChange(day.id, 'close', e.target.value)}
                                                    disabled={dayData.isClosed}
                                                    className="px-2 py-1 border rounded text-sm disabled:bg-gray-100 disabled:text-gray-400"
                                                />
                                            </div>
                                        </div>
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={dayData.isClosed}
                                                onChange={(e) => handleWorkingHoursChange(day.id, 'isClosed', e.target.checked)}
                                                className="rounded text-gray-900 focus:ring-gray-900"
                                            />
                                            <span className="text-sm text-gray-600">Closed</span>
                                        </label>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            </main>
            <Toast
                message={toast.message}
                type={toast.type}
                visible={toast.visible}
                onClose={() => setToast(prev => ({ ...prev, visible: false }))}
            />
        </div>
    );
}
