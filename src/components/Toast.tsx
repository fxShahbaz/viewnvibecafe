import { useEffect } from 'react';
import { X, CheckCircle, AlertCircle } from 'lucide-react';

interface ToastProps {
    message: string;
    type: 'success' | 'error';
    visible: boolean;
    onClose: () => void;
}

export const Toast = ({ message, type, visible, onClose }: ToastProps) => {
    useEffect(() => {
        if (visible) {
            const timer = setTimeout(() => {
                onClose();
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [visible, onClose]);

    if (!visible) return null;

    return (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border animate-in slide-in-from-top-2 fade-in duration-300 ${type === 'success'
                ? 'bg-white border-green-100 text-green-800'
                : 'bg-white border-red-100 text-red-800'
            }`}>
            {type === 'success' ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
            ) : (
                <AlertCircle className="h-5 w-5 text-red-500" />
            )}
            <p className="text-sm font-medium">{message}</p>
            <button onClick={onClose} className={`p-1 rounded-full hover:bg-gray-100 transition-colors ${type === 'success' ? 'hover:bg-green-50' : 'hover:bg-red-50'
                }`}>
                <X className="h-4 w-4 opacity-50" />
            </button>
        </div>
    );
};
