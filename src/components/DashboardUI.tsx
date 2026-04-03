'use client';

import { ReactNode } from 'react';
import { LucideIcon, Loader2 } from 'lucide-react';

// Page wrapper for consistent padding and layout
export function DashboardPageWrapper({ children, className = '' }: { children: ReactNode; className?: string }) {
    return (
        <div className={`p-4 sm:p-6 lg:p-8 ${className}`}>
            <div className="max-w-7xl mx-auto">
                {children}
            </div>
        </div>
    );
}

// Page header with icon, title, description, and actions
interface DashboardPageHeaderProps {
    title: string;
    description?: string;
    icon?: LucideIcon;
    actions?: ReactNode;
}

export function DashboardPageHeader({ title, description, icon: Icon, actions }: DashboardPageHeaderProps) {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
                {Icon && (
                    <div className="p-2.5 bg-gray-900 rounded-xl shadow-sm">
                        <Icon className="h-5 w-5 text-white" />
                    </div>
                )}
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{title}</h1>
                    {description && (
                        <p className="text-sm text-gray-500 mt-0.5">{description}</p>
                    )}
                </div>
            </div>
            {actions && (
                <div className="flex items-center gap-3">
                    {actions}
                </div>
            )}
        </div>
    );
}

// Standard card component
interface DashboardCardProps {
    children: ReactNode;
    className?: string;
    padding?: 'none' | 'sm' | 'md' | 'lg';
    hover?: boolean;
}

export function DashboardCard({ children, className = '', padding = 'md', hover = false }: DashboardCardProps) {
    const paddingClasses = {
        none: '',
        sm: 'p-4',
        md: 'p-5',
        lg: 'p-6',
    };

    return (
        <div className={`
            bg-white rounded-xl border border-gray-200/60 shadow-sm
            ${paddingClasses[padding]}
            ${hover ? 'hover:shadow-md hover:border-gray-300 transition-all duration-200 cursor-pointer' : ''}
            ${className}
        `}>
            {children}
        </div>
    );
}

// Stat card with icon
interface DashboardStatCardProps {
    title: string;
    value: string | number;
    icon?: LucideIcon;
    iconColor?: string;
    iconBgColor?: string;
    trend?: {
        value: number;
        isPositive: boolean;
    };
    subtitle?: string;
}

export function DashboardStatCard({
    title,
    value,
    icon: Icon,
    iconColor = 'text-white',
    iconBgColor = 'bg-gray-900',
    trend,
    subtitle
}: DashboardStatCardProps) {
    return (
        <DashboardCard>
            <div className="flex items-start justify-between">
                <div className="flex-1">
                    <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
                    <p className="text-2xl font-bold text-gray-900">{value}</p>
                    {subtitle && (
                        <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
                    )}
                    {trend && (
                        <p className={`text-xs mt-2 font-medium ${trend.isPositive ? 'text-emerald-600' : 'text-red-600'}`}>
                            {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
                        </p>
                    )}
                </div>
                {Icon && (
                    <div className={`p-2.5 rounded-xl ${iconBgColor}`}>
                        <Icon className={`h-5 w-5 ${iconColor}`} />
                    </div>
                )}
            </div>
        </DashboardCard>
    );
}

// Button component
interface DashboardButtonProps {
    children: ReactNode;
    onClick?: () => void;
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    icon?: LucideIcon;
    iconPosition?: 'left' | 'right';
    disabled?: boolean;
    loading?: boolean;
    className?: string;
    type?: 'button' | 'submit';
    fullWidth?: boolean;
}

export function DashboardButton({
    children,
    onClick,
    variant = 'primary',
    size = 'md',
    icon: Icon,
    iconPosition = 'left',
    disabled = false,
    loading = false,
    className = '',
    type = 'button',
    fullWidth = false
}: DashboardButtonProps) {
    const variantClasses = {
        primary: 'bg-gray-900 hover:bg-gray-800 text-white',
        secondary: 'bg-senoa-green hover:bg-senoa-green-dark text-white',
        outline: 'border-2 border-gray-200 hover:border-gray-300 text-gray-700 hover:bg-gray-50',
        ghost: 'text-gray-600 hover:text-gray-900 hover:bg-gray-100',
        danger: 'bg-red-500 hover:bg-red-600 text-white',
    };

    const sizeClasses = {
        sm: 'px-3 py-1.5 text-xs gap-1.5',
        md: 'px-4 py-2 text-sm gap-2',
        lg: 'px-5 py-2.5 text-sm gap-2',
    };

    const iconSizes = {
        sm: 'h-3.5 w-3.5',
        md: 'h-4 w-4',
        lg: 'h-4 w-4',
    };

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled || loading}
            className={`
                inline-flex items-center justify-center font-semibold rounded-lg
                transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed
                ${variantClasses[variant]}
                ${sizeClasses[size]}
                ${fullWidth ? 'w-full' : ''}
                ${className}
            `}
        >
            {loading ? (
                <Loader2 className={`${iconSizes[size]} animate-spin`} />
            ) : (
                <>
                    {Icon && iconPosition === 'left' && <Icon className={iconSizes[size]} />}
                    {children}
                    {Icon && iconPosition === 'right' && <Icon className={iconSizes[size]} />}
                </>
            )}
        </button>
    );
}

// Section component
interface DashboardSectionProps {
    title?: string;
    description?: string;
    icon?: LucideIcon;
    children: ReactNode;
    actions?: ReactNode;
    className?: string;
}

export function DashboardSection({ title, description, icon: Icon, children, actions, className = '' }: DashboardSectionProps) {
    return (
        <section className={`mb-6 ${className}`}>
            {(title || actions) && (
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        {Icon && <Icon className="h-5 w-5 text-gray-600" />}
                        {title && <h2 className="text-base font-semibold text-gray-900">{title}</h2>}
                        {description && <span className="text-sm text-gray-500 ml-1">{description}</span>}
                    </div>
                    {actions}
                </div>
            )}
            {children}
        </section>
    );
}

// Empty state
interface DashboardEmptyStateProps {
    icon?: LucideIcon;
    title: string;
    description?: string;
    action?: ReactNode;
}

export function DashboardEmptyState({ icon: Icon, title, description, action }: DashboardEmptyStateProps) {
    return (
        <DashboardCard className="text-center py-12">
            {Icon && (
                <div className="mx-auto w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                    <Icon className="h-7 w-7 text-gray-400" />
                </div>
            )}
            <h3 className="text-lg font-semibold text-gray-800 mb-1">{title}</h3>
            {description && (
                <p className="text-gray-500 text-sm mb-6 max-w-sm mx-auto">{description}</p>
            )}
            {action}
        </DashboardCard>
    );
}

// Tabs component
interface DashboardTabsProps {
    tabs: { id: string; label: string; icon?: LucideIcon; count?: number }[];
    activeTab: string;
    onTabChange: (id: string) => void;
}

export function DashboardTabs({ tabs, activeTab, onTabChange }: DashboardTabsProps) {
    return (
        <div className="flex gap-1 p-1 bg-gray-100 rounded-lg w-fit mb-6">
            {tabs.map((tab) => (
                <button
                    key={tab.id}
                    onClick={() => onTabChange(tab.id)}
                    className={`
                        flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-all
                        ${activeTab === tab.id
                            ? 'bg-white text-gray-900 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                        }
                    `}
                >
                    {tab.icon && <tab.icon className="h-4 w-4" />}
                    {tab.label}
                    {tab.count !== undefined && (
                        <span className={`
                            px-1.5 py-0.5 text-xs rounded-md font-medium
                            ${activeTab === tab.id ? 'bg-gray-900 text-white' : 'bg-gray-200 text-gray-600'}
                        `}>
                            {tab.count}
                        </span>
                    )}
                </button>
            ))}
        </div>
    );
}

// Badge component
interface DashboardBadgeProps {
    children: ReactNode;
    variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
    size?: 'sm' | 'md';
}

export function DashboardBadge({ children, variant = 'default', size = 'sm' }: DashboardBadgeProps) {
    const variantClasses = {
        default: 'bg-gray-100 text-gray-700',
        success: 'bg-emerald-50 text-emerald-700',
        warning: 'bg-amber-50 text-amber-700',
        danger: 'bg-red-50 text-red-700',
        info: 'bg-blue-50 text-blue-700',
    };

    const sizeClasses = {
        sm: 'px-2 py-0.5 text-xs',
        md: 'px-2.5 py-1 text-sm',
    };

    return (
        <span className={`
            inline-flex items-center font-medium rounded-md
            ${variantClasses[variant]}
            ${sizeClasses[size]}
        `}>
            {children}
        </span>
    );
}

// Table component
interface DashboardTableProps {
    headers: string[];
    children: ReactNode;
    className?: string;
}

export function DashboardTable({ headers, children, className = '' }: DashboardTableProps) {
    return (
        <div className={`overflow-x-auto ${className}`}>
            <table className="w-full">
                <thead>
                    <tr className="border-b border-gray-100">
                        {headers.map((header, index) => (
                            <th
                                key={index}
                                className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider"
                            >
                                {header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                    {children}
                </tbody>
            </table>
        </div>
    );
}

// Search input
interface DashboardSearchProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
}

export function DashboardSearch({ value, onChange, placeholder = 'Search...', className = '' }: DashboardSearchProps) {
    return (
        <div className={`relative ${className}`}>
            <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
            >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all"
            />
        </div>
    );
}

// Loading spinner
export function DashboardLoader({ className = '' }: { className?: string }) {
    return (
        <div className={`flex items-center justify-center py-12 ${className}`}>
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        </div>
    );
}

// Access denied component
export function DashboardAccessDenied() {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
                <svg className="h-8 w-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
            </div>
            <h1 className="text-xl font-bold text-gray-900 mb-2">Access Denied</h1>
            <p className="text-gray-500 text-sm max-w-sm">
                You do not have permission to view this page. Please contact the administrator if you believe this is an error.
            </p>
        </div>
    );
}
