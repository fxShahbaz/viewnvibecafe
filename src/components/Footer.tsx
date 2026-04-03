'use client';
import Link from 'next/link';
import { Instagram, Facebook, Phone, Mail, MapPin, ArrowUpRight, Clock, Star, Twitter, Linkedin } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useSettings } from '@/contexts/SettingsContext';

export const Footer = () => {
    const [year, setYear] = useState(new Date().getFullYear());
    const { settings } = useSettings();

    useEffect(() => {
        setYear(new Date().getFullYear());
    }, []);

    const formatTime = (time: string) => {
        if (!time) return '';
        const [h, m] = time.split(':');
        const hour = parseInt(h);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const hour12 = hour % 12 || 12;
        return `${hour12}:${m} ${ampm}`;
    };

    // Get today's hours or generic
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const todayHours = settings?.working_hours?.[today as keyof typeof settings.working_hours];

    return (
        <footer className="bg-[#1a1512] text-[#e8e0d5] relative overflow-hidden pt-24 pb-32 md:pb-12">
            {/* Decorative Top Border */}
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-senoa-accent/40 to-transparent" />

            <div className="max-w-[1400px] mx-auto px-4 md:px-8 relative z-10">

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-16 mb-20">

                    {/* Brand Section - Large */}
                    <div className="md:col-span-5 space-y-8">
                        <div>
                            <h2 className="text-5xl md:text-7xl font-belleza text-white mb-4 tracking-tight">View N Vibe</h2>
                            <p className="text-xl font-alegreya text-gray-400 italic">"Where the mountains meet the soul."</p>
                        </div>
                        <p className="text-gray-400 leading-relaxed font-alegreya max-w-sm text-lg">
                            Experience the finest rooftop dining in McLeod Ganj.
                            Pure vegetarian delicacies served with a side of breathtaking Himalayan sunsets.
                        </p>

                        <div className="flex gap-4">
                            <a href="https://www.instagram.com/viewnvibecafemcleodganj/" target="_blank" className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-all duration-300">
                                <Instagram className="h-5 w-5" />
                            </a>
                            <a href="https://share.google/fM1klFu12cOo328NA" target="_blank" className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-all duration-300">
                                <MapPin className="h-5 w-5" />
                            </a>
                            <a href="https://www.facebook.com/p/VIEW-N-VIBE-CAF%C3%89-Mcleodganj-7560090700-61569807702274/" target="_blank" className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-all duration-300">
                                <Facebook className="h-5 w-5" />
                            </a>
                            {settings?.social_links?.twitter && (
                                <a href={settings.social_links.twitter} target="_blank" className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-all duration-300">
                                    <Twitter className="h-5 w-5" />
                                </a>
                            )}
                            {settings?.social_links?.linkedin && (
                                <a href={settings.social_links.linkedin} target="_blank" className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-all duration-300">
                                    <Linkedin className="h-5 w-5" />
                                </a>
                            )}
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div className="md:col-span-2 md:col-start-7">
                        <h4 className="text-sm font-bold uppercase tracking-[0.2em] text-senoa-accent mb-8">Explore</h4>
                        <ul className="space-y-4 font-belleza text-xl text-gray-300">
                            <li><Link href="/" className="hover:text-white hover:translate-x-2 transition-all inline-block">Home</Link></li>
                            <li><Link href="/delivery" className="hover:text-white hover:translate-x-2 transition-all inline-block">Order Online</Link></li>
                            <li><Link href="/table-booking" className="hover:text-white hover:translate-x-2 transition-all inline-block">Book Table</Link></li>
                            <li><Link href="/about" className="hover:text-white hover:translate-x-2 transition-all inline-block">Our Story</Link></li>
                            <li><Link href="/contact" className="hover:text-white hover:translate-x-2 transition-all inline-block">Contact</Link></li>
                        </ul>
                    </div>

                    {/* Contact & Hours */}
                    <div className="md:col-span-4">
                        <h4 className="text-sm font-bold uppercase tracking-[0.2em] text-senoa-accent mb-8">Visit Us</h4>

                        <div className="space-y-6">
                            <a href="https://www.google.com/maps/dir//Top+floor,+Lord+Krishna+Boutique+Stay,+Temple+Rd,+McLeod+Ganj,+Dharamshala,+Himachal+Pradesh+176215/@32.2498478,76.3058324,15z/data=!3m1!4b1!4m8!4m7!1m0!1m5!1m1!1s0x391b5166c583de33:0x2e74f64dfe42a187!2m2!1d76.3238758!2d32.2364579?entry=ttu&g_ep=EgoyMDI2MDEwNi4wIKXMDSoASAFQAw%3D%3D" target="_blank" rel="noopener noreferrer" className="flex items-start gap-4 group cursor-pointer">
                                <div className="mt-1 p-2 rounded-full bg-white/5 group-hover:bg-senoa-accent transition-colors">
                                    <MapPin className="h-4 w-4" />
                                </div>
                                <div>
                                    <p className="text-white font-belleza text-lg mb-1">McLeod Ganj, Dharamshala</p>
                                    <p className="text-gray-400 font-alegreya text-sm whitespace-pre-line">McLeod Ganj, Dharamshala, Himachal Pradesh, 176219</p>
                                </div>
                            </a>

                            <a href="tel:+919857890700" className="flex items-start gap-4 group">
                                <div className="mt-1 p-2 rounded-full bg-white/5 group-hover:bg-senoa-accent transition-colors">
                                    <Phone className="h-4 w-4" />
                                </div>
                                <div>
                                    <p className="text-white font-belleza text-lg mb-1">+91 98578 90700</p>
                                    <p className="text-gray-400 font-alegreya text-sm">Call for Reservations</p>
                                </div>
                            </a>

                            <div className="flex items-start gap-4">
                                <div className="mt-1 p-2 rounded-full bg-white/5">
                                    <Clock className="h-4 w-4" />
                                </div>
                                <div>
                                    <p className="text-white font-belleza text-lg mb-1">Today's Hours</p>
                                    <p className="text-gray-400 font-alegreya text-sm">
                                        9:00 AM - 10:00 PM
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bottom Bar */}
                <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-bold uppercase tracking-widest text-gray-500">
                    <p>&copy; {year} View N Vibe Café.</p>
                    <div className="flex items-center gap-6">
                        <Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link>
                        <Link href="/terms-of-service" className="hover:text-white transition-colors">Terms of Service</Link>
                        <a href="https://celvix.in" target="_blank" className="text-senoa-accent hover:text-white transition-colors">Designed by Celvix</a>
                    </div>
                </div>
            </div>
        </footer>
    );
};
