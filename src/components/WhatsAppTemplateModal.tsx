'use client';

import { X, Send, MessageCircle, Phone, Heart, CheckCircle, AlertCircle } from 'lucide-react';

interface WhatsAppTemplateModalProps {
    isOpen: boolean;
    onClose: () => void;
    customerName: string;
    customerPhone: string;
    restaurantName: string;
    googleReviewLink: string;
}

interface Template {
    id: string;
    name: string;
    icon: React.ReactNode;
    color: string;
    message: string;
}

export const WhatsAppTemplateModal = ({
    isOpen,
    onClose,
    customerName,
    customerPhone,
    restaurantName,
    googleReviewLink
}: WhatsAppTemplateModalProps) => {
    if (!isOpen) return null;

    const templates: Template[] = [
        {
            id: 'missed-call',
            name: 'Missed Call Follow-up',
            icon: <Phone className="h-4 w-4" />,
            color: 'bg-orange-50 border-orange-200 text-orange-700',
            message: `Hi ${customerName}
We saw your review for ${restaurantName} and tried calling you but couldn't connect.
Please reply here or call us back — we'd love to fix this for you.`
        },
        {
            id: 'acknowledgement',
            name: 'Acknowledgement',
            icon: <MessageCircle className="h-4 w-4" />,
            color: 'bg-blue-50 border-blue-200 text-blue-700',
            message: `Hi ${customerName},
Thanks for your feedback on ${restaurantName}.
Sorry your experience wasn't great.
Please tell us what went wrong — we're listening.`
        },
        {
            id: 'problem-solving',
            name: 'Problem-Solving',
            icon: <AlertCircle className="h-4 w-4" />,
            color: 'bg-yellow-50 border-yellow-200 text-yellow-700',
            message: `Hi ${customerName}
We saw your review for ${restaurantName} — this isn't the experience we want you to have.
Tell us what went wrong so we can fix it right away.`
        },
        {
            id: 'issue-resolved',
            name: 'After Issue Resolved',
            icon: <CheckCircle className="h-4 w-4" />,
            color: 'bg-green-50 border-green-200 text-green-700',
            message: `Hi ${customerName}
Thanks for letting us fix the issue at ${restaurantName}.
If you feel better now, we'd really appreciate an updated Google review.

Rate us: ${googleReviewLink || '[Google Review Link]'}`
        },
        {
            id: 'emotional',
            name: 'Emotional Touch',
            icon: <Heart className="h-4 w-4" />,
            color: 'bg-pink-50 border-pink-200 text-pink-700',
            message: `Hi ${customerName}
We're a small local business and your experience at ${restaurantName} truly matters.
Sorry you had a bad time — please give us one chance to make it right.`
        }
    ];

    const handleTemplateClick = (template: Template) => {
        let phoneNumber = customerPhone.replace(/[^0-9]/g, '');
        // Ensure 91 prefix for India, but don't double add it
        if (phoneNumber.length === 10) {
            phoneNumber = '91' + phoneNumber;
        } else if (phoneNumber.startsWith('0')) {
            phoneNumber = '91' + phoneNumber.substring(1);
        }

        // Use URLSearchParams for robust encoding of emojis and special characters
        const url = new URL('https://api.whatsapp.com/send');
        url.searchParams.append('phone', phoneNumber);
        url.searchParams.append('text', template.message);

        window.open(url.toString(), '_blank');
        onClose();
    };

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/60 z-50 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
                    {/* Header */}
                    <div className="p-4 border-b flex items-center justify-between bg-white shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="p-1.5 bg-green-100 rounded-lg text-green-600">
                                <MessageCircle className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-gray-900 leading-tight">Select Message</h2>
                                <p className="text-[11px] text-gray-500">Choose a template to send on WhatsApp</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-1.5 rounded-full hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Customer Info */}
                    <div className="px-4 py-2 bg-gray-50/50 border-b flex items-center justify-between shrink-0">
                        <div className="flex items-center gap-2 text-xs text-gray-600">
                            <span className="text-gray-400">To:</span>
                            <span className="font-semibold text-gray-900">{customerName}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] font-medium text-gray-500 bg-white px-2 py-0.5 rounded-md border shadow-sm">
                            <Phone className="h-2.5 w-2.5" />
                            {customerPhone}
                        </div>
                    </div>

                    {/* Templates List */}
                    <div className="p-3 space-y-2 overflow-y-auto custom-scrollbar">
                        {templates.map((template) => (
                            <button
                                key={template.id}
                                onClick={() => handleTemplateClick(template)}
                                className="group w-full text-left p-3 rounded-lg border border-gray-100 bg-white hover:border-green-500/30 hover:shadow-sm hover:bg-green-50/30 transition-all duration-200 flex gap-3 items-start"
                            >
                                {/* Icon */}
                                <div className={`p-2 rounded-lg shrink-0 ${template.color.replace('border-', '').replace('text-', 'bg-').replace('700', '100')} ${template.color.split(' ').find(c => c.startsWith('text-'))}`}>
                                    {template.icon}
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between mb-0.5">
                                        <h3 className="text-sm font-semibold text-gray-900 group-hover:text-green-700 transition-colors">
                                            {template.name}
                                        </h3>
                                        <Send className="h-3 w-3 text-gray-300 group-hover:text-green-600 transition-colors -translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100" />
                                    </div>
                                    <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed group-hover:text-gray-700">
                                        {template.message}
                                    </p>
                                </div>
                            </button>
                        ))}
                    </div>

                    {/* Footer */}
                    <div className="p-2 bg-gray-50 border-t text-center shrink-0">
                        <p className="text-[10px] text-gray-400">Messages will open in WhatsApp</p>
                    </div>
                </div>
            </div>
        </>
    );
};
