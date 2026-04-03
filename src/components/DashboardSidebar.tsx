'use client';

import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  LayoutDashboard,
  ClipboardEdit,
  Tag,
  Megaphone,
  BarChart3,
  Calendar,
  Database,
  LifeBuoy,
  LogOut,
  PlusCircle,
  X,
  MessageSquare,
  Phone,
  Settings,
  QrCode,
  Share2,
  Loader2,
  Download,
  Star
} from 'lucide-react';
import { signOut, supabase } from '@/lib/supabase';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { QRCodeCanvas } from 'qrcode.react';
import html2canvas from 'html2canvas';
import { useDisableScroll } from '@/hooks/useDisableScroll';
import dynamic from 'next/dynamic';

const ConfirmationModal = dynamic(() => import('@/components/ConfirmationModal').then(mod => mod.ConfirmationModal));

interface DashboardSidebarProps {
  onCreateOrder: () => void;
  isOpen: boolean;
  onClose: () => void;
}

const SupportModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  useDisableScroll(isOpen);
  if (!isOpen) return null;
  const supportNumber = '917979057085';
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm" onClick={e => e.stopPropagation()}>
        <div className="p-5 border-b flex justify-between items-center">
          <h2 className="text-lg font-bold text-gray-900">Contact Support</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-full transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <p className="text-sm text-center text-gray-600">
            For any questions or issues, please reach out to us.
          </p>
          <div className="flex gap-3">
            <a
              href={`https://wa.me/${supportNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 text-sm font-semibold p-3 rounded-xl border-2 border-green-100 bg-green-50 text-green-700 hover:bg-green-100 transition-all"
            >
              <MessageSquare className="h-4 w-4" />
              <span>WhatsApp</span>
            </a>
            <a
              href={`tel:${supportNumber}`}
              className="flex-1 flex items-center justify-center gap-2 text-sm font-semibold p-3 rounded-xl border-2 border-gray-100 hover:bg-gray-50 transition-all"
            >
              <Phone className="h-4 w-4" />
              <span>Call Us</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

const QRModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  useDisableScroll(isOpen);
  const [url, setUrl] = useState('');
  const [businessName, setBusinessName] = useState('View N Vibe');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setUrl(`${window.location.origin}/dine-in`);
    }

    const fetchSettings = async () => {
      try {
        const { data } = await supabase.from('restaurant_settings').select('business_name').single();
        if (data?.business_name) {
          setBusinessName(data.business_name);
        }
      } catch (error) {
        console.error('Error fetching settings:', error);
      } finally {
        setLoading(false);
      }
    };

    if (isOpen) {
      fetchSettings();
    }
  }, [isOpen]);

  const handleDownload = async () => {
    const element = document.getElementById('qr-card-content');
    if (element) {
      try {
        const canvas = await html2canvas(element, {
          scale: 3,
          ignoreElements: (element) => element.classList.contains('no-download')
        } as any);
        const link = document.createElement('a');
        link.download = `view-n-vibe-qr.png`;
        link.href = canvas.toDataURL();
        link.click();
      } catch (e) {
        console.error('Download error:', e);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4 print:p-0" onClick={onClose}>
      <div
        id="qr-card-content"
        className="bg-white rounded-3xl shadow-2xl w-full max-w-[320px] p-5 flex flex-col items-center gap-4 relative overflow-hidden max-h-[90vh] overflow-y-auto print:shadow-none print:max-h-none print:w-auto"
        onClick={e => e.stopPropagation()}
      >

        {/* Background Pattern */}
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-senoa-green to-senoa-accent"></div>

        <div className="flex justify-between w-full items-center mt-1">
          <div className="flex flex-col">
            <h2 className="text-lg font-bold text-gray-900">Scan & Order</h2>
            <p className="text-xs text-senoa-green font-medium">{businessName}</p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-full transition-colors print:hidden no-download"><X size={18} className="text-gray-500" /></button>
        </div>

        <div className="p-3 bg-white border border-senoa-green/20 rounded-2xl shadow-inner relative group print:border-none print:shadow-none">
          {loading ? (
            <div className="h-[160px] w-[160px] flex items-center justify-center">
              <Loader2 className="animate-spin text-senoa-green" size={24} />
            </div>
          ) : (
            url && (
              <QRCodeCanvas
                id="qr-code-canvas"
                value={url}
                size={160}
                level="H"
                includeMargin={true}
                imageSettings={{
                  src: "/images/hero.webp",
                  height: 32,
                  width: 32,
                  excavate: true,
                }}
              />
            )
          )}
        </div>

        <div className="text-center space-y-1.5">
          <p className="text-xs font-medium text-gray-700">
            Scan to view our digital menu
          </p>
          <div className="bg-gray-50 px-3 py-1 rounded-lg border border-gray-100 print:hidden">
            <p className="text-[10px] text-gray-400 break-all">{url}</p>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-2 w-full print:hidden no-download">
          <button onClick={handleDownload} className="flex-1 py-2 rounded-xl bg-white border border-gray-200 text-gray-700 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-gray-50 transition-all">
            <Download size={14} /> Download
          </button>
          <button onClick={() => window.print()} className="flex-1 py-2 rounded-xl bg-gray-900 text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-gray-800 transition-all shadow-lg hover:shadow-xl">
            <Share2 size={14} /> Print
          </button>
        </div>

        {/* Disclaimer Note */}
        <div className="bg-red-50 border border-red-100 rounded-xl p-3 w-full text-center space-y-2 print:hidden no-download">
          <p className="text-[10px] text-red-600 leading-relaxed">
            <span className="font-bold">Note:</span> Digital menu only. No ordering system involved.
          </p>
          <a href="tel:+917979057085" className="inline-flex items-center gap-1.5 bg-white border border-red-200 text-red-700 px-3 py-1.5 rounded-lg text-[10px] font-bold hover:bg-red-50 transition-colors shadow-sm">
            <Phone size={12} /> Support: +91 79790 57085
          </a>
        </div>
      </div>
    </div>
  );
};

export const DashboardSidebar = ({ onCreateOrder, isOpen, onClose }: DashboardSidebarProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    const fetchUnread = async () => {
      const { count } = await supabase
        .from('contact_messages')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'unread');
      setUnreadCount(count || 0);
    };

    fetchUnread();

    const channel = supabase
      .channel('sidebar_messages')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contact_messages' }, () => fetchUnread())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleLogoutClick = () => {
    setIsLogoutConfirmOpen(true);
  };

  const confirmLogout = async () => {
    setIsLogoutConfirmOpen(false);
    await signOut();
    window.location.href = '/dashboard/login';
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Messages', path: '/dashboard/messages', icon: MessageSquare },
    { name: 'Ratings', path: '/dashboard/ratings', icon: Star },
    { name: 'Edit Menu', path: '/dashboard/edit-menu', icon: ClipboardEdit },
    { name: 'Reservations', path: '/dashboard/reservations', icon: Calendar },
    { name: 'Scan & QR Order', path: '#qr', icon: QrCode },
    { name: 'Coupons', path: '/dashboard/coupons', icon: Tag },
    { name: 'Marketing', path: '/dashboard/marketing', icon: Megaphone },
    { name: 'Analytics', path: '/dashboard/analytics', icon: BarChart3 },
    { name: 'Database', path: '/dashboard/database', icon: Database },
    { name: 'Settings', path: '/dashboard/settings', icon: Settings },
  ];

  return (
    <>
      <SupportModal isOpen={isSupportModalOpen} onClose={() => setIsSupportModalOpen(false)} />
      <QRModal isOpen={isQRModalOpen} onClose={() => setIsQRModalOpen(false)} />

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden"
          onClick={onClose}
        />
      )}

      <div className={`w-56 h-screen fixed left-0 top-0 bg-senoa-green-dark z-50 flex flex-col justify-between font-sans transition-transform duration-300 md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div>
          {/* Mobile Close Button */}
          <button
            onClick={onClose}
            className="absolute right-3 top-4 p-2 md:hidden text-gray-400 hover:text-white z-50"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Logo Section */}
          <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10">
            <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-white/10 p-1">
              <Image
                src="/images/hero.webp"
                alt="View N Vibe Café"
                fill
                className="object-contain"
              />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">View N Vibe</h1>
              <p className="text-xs text-gray-500">Dashboard</p>
            </div>
          </div>

          {/* Create Order Button */}
          <div className="px-3 pt-4 pb-2">
            <button
              onClick={onCreateOrder}
              className="w-full flex items-center justify-center gap-2 bg-senoa-accent text-white px-4 py-3 rounded-xl hover:bg-senoa-accent/90 transition-all shadow-lg shadow-senoa-accent/20 text-sm font-semibold"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Create Order</span>
            </button>
          </div>

          {/* Navigation */}
          <nav className="px-3 mt-2 space-y-1">
            {navItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    if (item.path === '#qr') {
                      e.preventDefault();
                      setIsQRModalOpen(true);
                    }
                  }}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-all text-sm ${isActive || (item.path === '#qr' && isQRModalOpen)
                    ? 'bg-white/10 text-white font-medium'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                    }`}
                >
                  <item.icon className={`h-[18px] w-[18px] ${isActive ? 'text-senoa-accent' : ''}`} />
                  <span>{item.name}</span>
                  {item.name === 'Messages' && unreadCount > 0 ? (
                    <div className="ml-auto bg-senoa-accent text-white text-[10px] font-bold px-2 py-0.5 rounded-full leading-none min-w-[20px] text-center">
                      {unreadCount}
                    </div>
                  ) : isActive && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-senoa-accent" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section */}
        <div className="p-4 border-t border-white/10 space-y-1">
          <button
            onClick={() => setIsSupportModalOpen(true)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-gray-400 hover:bg-white/5 hover:text-white transition-all text-sm"
          >
            <LifeBuoy className="h-[18px] w-[18px]" />
            <span>Support</span>
          </button>
          <button
            onClick={handleLogoutClick}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all text-sm"
          >
            <LogOut className="h-[18px] w-[18px]" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      <ConfirmationModal
        isOpen={isLogoutConfirmOpen}
        onClose={() => setIsLogoutConfirmOpen(false)}
        onConfirm={confirmLogout}
        title="Logout Confirmation"
        message="Are you sure you want to logout from the dashboard?"
        confirmText="Logout"
        cancelText="Cancel"
      />
    </>
  );
};
