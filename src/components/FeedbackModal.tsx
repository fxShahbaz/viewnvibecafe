'use client';

import { useState, useEffect, useRef } from 'react';
import { Star, X, User, ExternalLink, Info } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useDisableScroll } from '@/hooks/useDisableScroll';

interface FeedbackModalProps {
    isOpen: boolean;
    onClose: () => void;
    customerInfo?: { name?: string; phone?: string }; // Optional context
}

export const FeedbackModal = ({ isOpen, onClose, customerInfo }: FeedbackModalProps) => {
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [feedback, setFeedback] = useState('');
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [step, setStep] = useState<'rating' | 'form' | 'thankyou' | 'redirecting'>('rating');

    // Disable scroll when modal is open
    useDisableScroll(isOpen);

    // Use ref to store the redirect URL to avoid stale closure issues
    const redirectUrlRef = useRef<string>('');
    const settingsFetchedRef = useRef(false);

    // Fetch Google Review link once on mount and keep it updated
    useEffect(() => {
        // Prevent duplicate fetches
        if (settingsFetchedRef.current || redirectUrlRef.current) return;
        settingsFetchedRef.current = true;

        const fetchSettings = async () => {
            try {
                const { data } = await supabase
                    .from('restaurant_settings')
                    .select('google_review_link')
                    .single();
                if (data?.google_review_link) {
                    redirectUrlRef.current = data.google_review_link;
                }
            } catch (err) {
                // Silently fail
            }
        };
        fetchSettings();
    }, []);

    useEffect(() => {
        if (!isOpen) {
            // Reset state when closed
            setRating(0);
            setFeedback('');
            setName(customerInfo?.name || '');
            setPhone(customerInfo?.phone || '');
            setStep('rating');
        } else {
            // Pre-fill from context if available
            setName(customerInfo?.name || '');
            setPhone(customerInfo?.phone || '');
        }
    }, [isOpen, customerInfo]);

    const handleRatingClick = async (selectedRating: number) => {
        setRating(selectedRating);

        if (selectedRating >= 4) {
            // 4-5 stars: Show redirecting state
            setStep('redirecting');

            // Get redirect URL - fetch if not already loaded
            let url = redirectUrlRef.current;
            if (!url) {
                try {
                    const { data } = await supabase
                        .from('restaurant_settings')
                        .select('google_review_link')
                        .single();
                    if (data?.google_review_link) {
                        url = data.google_review_link;
                        redirectUrlRef.current = url;
                    }
                } catch (err) {
                    console.warn('[FeedbackModal] Could not fetch redirect URL:', err);
                }
            }

            // Redirect immediately - don't wait for DB update
            if (url) {
                window.open(url, '_blank');
            } else {
                console.warn('[FeedbackModal] No Google review link configured');
            }

            // Fire and forget - save the rating count in background
            incrementRatingCount(selectedRating).catch(err =>
                console.warn('[FeedbackModal] Background update failed:', err)
            );

            // Close modal after a brief moment to show thank you
            setTimeout(() => {
                onClose();
            }, 500);
        } else {
            // 1-3 stars: Show form to collect customer info
            setStep('form');
        }
    };

    const incrementRatingCount = async (star: number) => {
        try {
            const { data: existingData, error: fetchError } = await supabase
                .from('rating_counts')
                .select('*')
                .eq('star', star)
                .maybeSingle();

            if (fetchError) {
                console.warn('[FeedbackModal] rating_counts table may not exist:', fetchError.message);
                return;
            }

            if (existingData) {
                await supabase
                    .from('rating_counts')
                    .update({ count: existingData.count + 1, updated_at: new Date().toISOString() })
                    .eq('star', star);
            } else {
                await supabase
                    .from('rating_counts')
                    .insert({ star: star, count: 1 });
            }
            console.log(`[FeedbackModal] Saved ${star}-star count`);
        } catch (error) {
            console.warn('[FeedbackModal] Could not save rating count:', error);
        }
    };

    const submitFeedback = async () => {
        if (!name.trim() || !phone.trim()) {
            alert('Please enter your name and phone number');
            return;
        }

        setIsSubmitting(true);

        // Show success immediately (optimistic UI)
        setStep('thankyou');
        setIsSubmitting(false);

        // Try to save to DB with timeout - don't block UI
        const savePromise = supabase.from('feedback').insert([{
            rating: rating,
            message: feedback,
            customer_info: { name: name.trim(), phone: phone.trim() }
        }]);

        // Race between save and timeout
        Promise.race([
            savePromise,
            new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000))
        ]).catch(err => {
            console.warn('[FeedbackModal] Save failed or timed out:', err);
        });

        // Close after showing thank you
        setTimeout(() => {
            onClose();
        }, 1200);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl overflow-hidden animate-in zoom-in-95 duration-200 relative">

                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-1 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors z-10"
                >
                    <X className="h-5 w-5" />
                </button>

                <div className="p-6 text-center">

                    {/* Step: Rating Selection */}
                    {step === 'rating' && (
                        <>
                            <h2 className="text-xl font-bold text-gray-900 mb-2">Rate your experience</h2>
                            <p className="text-gray-500 text-sm mb-6">Tap a star to rate us!</p>

                            {/* Stars */}
                            <div className="flex justify-center gap-2 mb-6">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        onMouseEnter={() => setHoverRating(star)}
                                        onMouseLeave={() => setHoverRating(0)}
                                        onClick={() => handleRatingClick(star)}
                                        className="focus:outline-none transition-transform hover:scale-110 active:scale-95"
                                    >
                                        <Star
                                            className={`h-10 w-10 transition-colors ${(hoverRating || rating) >= star
                                                ? 'fill-amber-400 text-amber-400'
                                                : 'text-gray-300'
                                                }`}
                                        />
                                    </button>
                                ))}
                            </div>

                            {/* Info about 4-5 star redirect */}
                            <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-xl text-left">
                                <Info className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                                <p className="text-xs text-blue-700">
                                    <span className="font-semibold">4-5 star ratings</span> will be counted and you'll be redirected to leave a Google review.
                                    <span className="font-semibold"> 1-3 star ratings</span> help us improve - we'll ask for your contact to follow up!
                                </p>
                            </div>
                        </>
                    )}

                    {/* Step: Form for 1-3 stars */}
                    {step === 'form' && (
                        <div className="animate-in slide-in-from-right duration-300">
                            <div className="flex justify-center gap-1 mb-4">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                        key={star}
                                        className={`h-6 w-6 ${star <= rating
                                            ? 'fill-amber-400 text-amber-400'
                                            : 'text-gray-200'
                                            }`}
                                    />
                                ))}
                            </div>

                            <h2 className="text-lg font-bold text-gray-900 mb-1">We'd love to hear from you</h2>
                            <p className="text-gray-500 text-sm mb-4">Help us improve by sharing your thoughts</p>

                            <div className="space-y-3 text-left">
                                {/* Name Input */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-600 mb-1">
                                        Your Name <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <input
                                            type="text"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="Enter your name"
                                            className="w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none"
                                        />
                                    </div>
                                </div>

                                {/* Phone Input */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-600 mb-1">
                                        Phone Number <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative flex">
                                        <span className="inline-flex items-center px-3 bg-gray-50 border border-r-0 border-gray-200 rounded-l-lg text-sm text-gray-500">
                                            +91
                                        </span>
                                        <input
                                            type="tel"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                            placeholder="10-digit number"
                                            className="w-full px-3 py-2.5 border border-gray-200 rounded-r-lg text-sm focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none"
                                        />
                                    </div>
                                </div>

                                {/* Feedback Textarea */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-600 mb-1">
                                        What can we improve? (optional)
                                    </label>
                                    <textarea
                                        value={feedback}
                                        onChange={(e) => setFeedback(e.target.value)}
                                        placeholder="Tell us how we can do better..."
                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none resize-none h-20"
                                    />
                                </div>

                                <button
                                    onClick={submitFeedback}
                                    disabled={isSubmitting || !name.trim() || !phone.trim() || phone.length < 10}
                                    className="w-full bg-gray-900 text-white font-medium py-3 rounded-lg text-sm hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Step: Thank You (for 1-3 stars) */}
                    {step === 'thankyou' && (
                        <div className="py-8 animate-in zoom-in duration-300">
                            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Star className="h-8 w-8 text-green-600 fill-green-600" />
                            </div>
                            <h2 className="text-xl font-bold text-gray-900 mb-2">Thank You!</h2>
                            <p className="text-gray-500 text-sm">
                                Your feedback helps us improve.<br />We'll reach out to you soon!
                            </p>
                        </div>
                    )}

                    {/* Step: Redirecting (for 4-5 stars) */}
                    {step === 'redirecting' && (
                        <div className="py-8 animate-in zoom-in duration-300">
                            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <div className="flex">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <Star
                                            key={star}
                                            className={`h-4 w-4 ${star <= rating
                                                ? 'fill-amber-500 text-amber-500'
                                                : 'text-amber-200'
                                                }`}
                                        />
                                    ))}
                                </div>
                            </div>
                            <h2 className="text-xl font-bold text-gray-900 mb-2">Thank You! 🎉</h2>
                            <p className="text-gray-500 text-sm mb-4">
                                We're so glad you loved your experience!
                            </p>
                            <div className="flex items-center justify-center gap-2 text-blue-600 animate-pulse">
                                <ExternalLink className="h-4 w-4" />
                                <span className="text-sm font-medium">Opening Google Maps...</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
