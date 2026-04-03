'use client';

import { useState, useEffect, useMemo } from 'react';
import { X, Check, ChevronDown } from 'lucide-react';
import type { ModifierGroup, ModifierOption, AddOn, SelectedModifier } from '@/types';
import { useDisableScroll } from '@/hooks/useDisableScroll';

interface ItemCustomizationModalProps {
    isOpen: boolean;
    onClose: () => void;
    itemName: string;
    basePrice: number;
    priceLabel?: string;
    modifiers: ModifierGroup[];
    addons: AddOn[];
    gst_percent: number;
    onAddToCart: (
        selectedModifiers: SelectedModifier[],
        selectedAddons: AddOn[],
        totalPrice: number
    ) => void;
}

export function ItemCustomizationModal({
    isOpen,
    onClose,
    itemName,
    basePrice,
    priceLabel,
    modifiers,
    addons,
    gst_percent,
    onAddToCart
}: ItemCustomizationModalProps) {
    useDisableScroll(isOpen);
    // Track selections: groupName -> selected options
    const [selectedModifiers, setSelectedModifiers] = useState<Record<string, ModifierOption[]>>({});
    const [selectedAddons, setSelectedAddons] = useState<Set<string>>(new Set());
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

    // Reset selections when modal opens
    useEffect(() => {
        if (isOpen) {
            setSelectedModifiers({});
            setSelectedAddons(new Set());
            // Expand all groups by default
            const allGroups = new Set([...modifiers.map(m => m.name), 'addons']);
            setExpandedGroups(allGroups);
        }
    }, [isOpen, modifiers]);

    // Calculate total price
    const totalPrice = useMemo(() => {
        let total = basePrice;

        // Add modifier prices
        Object.values(selectedModifiers).forEach(options => {
            options.forEach(opt => {
                total += opt.price;
            });
        });

        // Add addon prices
        addons.forEach(addon => {
            if (selectedAddons.has(addon.name)) {
                total += addon.price;
            }
        });

        return total;
    }, [basePrice, selectedModifiers, selectedAddons, addons]);

    // Check if all required modifiers are selected
    const isValid = useMemo(() => {
        return modifiers
            .filter(m => m.required)
            .every(m => (selectedModifiers[m.name]?.length || 0) > 0);
    }, [modifiers, selectedModifiers]);

    // Count missing required selections
    const missingRequired = useMemo(() => {
        return modifiers
            .filter(m => m.required)
            .filter(m => (selectedModifiers[m.name]?.length || 0) === 0)
            .map(m => m.name);
    }, [modifiers, selectedModifiers]);

    if (!isOpen) return null;

    const handleModifierToggle = (group: ModifierGroup, option: ModifierOption) => {
        setSelectedModifiers(prev => {
            const current = prev[group.name] || [];
            const isSelected = current.some(o => o.name === option.name);

            if (group.multiSelect) {
                // Toggle for multi-select
                if (isSelected) {
                    return {
                        ...prev,
                        [group.name]: current.filter(o => o.name !== option.name)
                    };
                } else {
                    return {
                        ...prev,
                        [group.name]: [...current, option]
                    };
                }
            } else {
                // Single select - replace
                if (isSelected) {
                    return {
                        ...prev,
                        [group.name]: []
                    };
                } else {
                    return {
                        ...prev,
                        [group.name]: [option]
                    };
                }
            }
        });
    };

    const handleAddonToggle = (addonName: string) => {
        setSelectedAddons(prev => {
            const newSet = new Set(prev);
            if (newSet.has(addonName)) {
                newSet.delete(addonName);
            } else {
                newSet.add(addonName);
            }
            return newSet;
        });
    };

    const toggleGroup = (groupName: string) => {
        setExpandedGroups(prev => {
            const newSet = new Set(prev);
            if (newSet.has(groupName)) {
                newSet.delete(groupName);
            } else {
                newSet.add(groupName);
            }
            return newSet;
        });
    };

    const handleAddToCart = () => {
        const formattedModifiers: SelectedModifier[] = Object.entries(selectedModifiers)
            .filter(([_, selections]) => selections.length > 0)
            .map(([groupName, selections]) => ({
                groupName,
                selections
            }));

        const formattedAddons: AddOn[] = addons.filter(a => selectedAddons.has(a.name));

        onAddToCart(formattedModifiers, formattedAddons, totalPrice);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-end sm:items-center justify-center backdrop-blur-sm" onClick={onClose}>
            <div
                className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full sm:max-w-md max-h-[90vh] overflow-hidden flex flex-col"
                onClick={e => e.stopPropagation()}
                style={{ animation: 'slideUp 0.3s ease-out' }}
            >
                {/* Header */}
                <div className="relative px-4 pt-4 pb-2">
                    {/* Drag Handle for mobile */}
                    <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-10 h-1 bg-gray-300 rounded-full sm:hidden" />

                    <div className="flex items-start justify-between">
                        <div className="flex-1 pr-4">
                            <h2 className="text-lg font-bold text-gray-900">{itemName}</h2>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-base font-semibold text-senoa-green">₹{basePrice}</span>
                                {priceLabel && (
                                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                                        {priceLabel}
                                    </span>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-1.5 -mr-1 -mt-1 hover:bg-gray-100 rounded-full transition-colors"
                        >
                            <X className="h-5 w-5 text-gray-400" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto">
                    {/* Modifier Groups */}
                    {modifiers.map((group, groupIndex) => {
                        const isExpanded = expandedGroups.has(group.name);
                        const selectedCount = selectedModifiers[group.name]?.length || 0;
                        const isMissing = group.required && selectedCount === 0;

                        return (
                            <div key={groupIndex} className="border-t border-gray-100">
                                {/* Group Header */}
                                <button
                                    onClick={() => toggleGroup(group.name)}
                                    className="w-full px-4 py-2.5 flex items-center justify-between bg-gray-50/50 hover:bg-gray-50 transition-colors"
                                >
                                    <div className="flex items-center gap-2">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-semibold text-sm text-gray-900 text-left">{group.name}</h3>
                                                {group.required && (
                                                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isMissing
                                                        ? 'text-red-600 bg-red-100'
                                                        : 'text-green-600 bg-green-100'
                                                        }`}>
                                                        {isMissing ? 'Required' : '✓'}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[11px] text-gray-500 text-left">
                                                {group.multiSelect ? 'Select one or more' : 'Select one'}
                                                {selectedCount > 0 && ` • ${selectedCount} selected`}
                                            </p>
                                        </div>
                                    </div>
                                    <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                </button>

                                {/* Options */}
                                {isExpanded && (
                                    <div className="px-3 pb-2 space-y-1.5">
                                        {group.options.map((option, optionIndex) => {
                                            const isSelected = (selectedModifiers[group.name] || [])
                                                .some(o => o.name === option.name);

                                            return (
                                                <button
                                                    key={optionIndex}
                                                    onClick={() => handleModifierToggle(group, option)}
                                                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl transition-all ${isSelected
                                                        ? 'bg-gradient-to-r from-green-50 to-emerald-50 ring-1 ring-senoa-green/30'
                                                        : 'bg-white hover:bg-gray-50 border border-gray-100'
                                                        }`}
                                                >
                                                    {/* Radio/Checkbox */}
                                                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${isSelected
                                                        ? 'border-senoa-green bg-senoa-green shadow-sm shadow-green-200'
                                                        : 'border-gray-300 bg-white'
                                                        }`}>
                                                        {isSelected && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
                                                    </div>

                                                    {/* Option Info */}
                                                    <div className="flex-1 text-left">
                                                        <span className={`text-sm font-medium ${isSelected ? 'text-gray-900' : 'text-gray-700'}`}>
                                                            {option.name}
                                                        </span>
                                                    </div>

                                                    {/* Price */}
                                                    {option.price > 0 && (
                                                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${isSelected
                                                            ? 'text-senoa-green bg-white/80'
                                                            : 'text-gray-500 bg-gray-100'
                                                            }`}>
                                                            +₹{option.price}
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {/* Add-ons */}
                    {addons.length > 0 && (
                        <div className="border-t border-gray-100">
                            {/* Group Header */}
                            <button
                                onClick={() => toggleGroup('addons')}
                                className="w-full px-4 py-2.5 flex items-center justify-between bg-gray-50/50 hover:bg-gray-50 transition-colors"
                            >
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-semibold text-sm text-gray-900">Extra Add-ons</h3>
                                        <span className="text-[10px] font-medium text-gray-500 bg-gray-200 px-1.5 py-0.5 rounded">
                                            Optional
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-gray-500 text-left">
                                        Enhance your order
                                        {selectedAddons.size > 0 && ` • ${selectedAddons.size} selected`}
                                    </p>
                                </div>
                                <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${expandedGroups.has('addons') ? 'rotate-180' : ''}`} />
                            </button>

                            {/* Add-on Options */}
                            {expandedGroups.has('addons') && (
                                <div className="px-3 pb-2 space-y-1.5">
                                    {addons.map((addon, index) => {
                                        const isSelected = selectedAddons.has(addon.name);

                                        return (
                                            <button
                                                key={index}
                                                onClick={() => handleAddonToggle(addon.name)}
                                                className={`w-full flex items-center gap-3 p-2.5 rounded-xl transition-all ${isSelected
                                                    ? 'bg-gradient-to-r from-green-50 to-emerald-50 ring-1 ring-senoa-green/30'
                                                    : 'bg-white hover:bg-gray-50 border border-gray-100'
                                                    }`}
                                            >
                                                {/* Checkbox */}
                                                <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all ${isSelected
                                                    ? 'border-senoa-green bg-senoa-green shadow-sm shadow-green-200'
                                                    : 'border-gray-300 bg-white'
                                                    }`}>
                                                    {isSelected && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
                                                </div>

                                                {/* Option Info */}
                                                <div className="flex-1 text-left">
                                                    <span className={`text-sm font-medium ${isSelected ? 'text-gray-900' : 'text-gray-700'}`}>
                                                        {addon.name}
                                                    </span>
                                                </div>

                                                {/* Price */}
                                                <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${isSelected
                                                    ? 'text-senoa-green bg-white/80'
                                                    : 'text-gray-500 bg-gray-100'
                                                    }`}>
                                                    +₹{addon.price}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Empty state */}
                    {modifiers.length === 0 && addons.length === 0 && (
                        <div className="text-center py-12 px-6">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Check className="h-8 w-8 text-gray-400" />
                            </div>
                            <p className="text-gray-500">No customization options available</p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-4 py-3 border-t border-gray-100 bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
                    {/* Validation Message */}
                    {!isValid && missingRequired.length > 0 && (
                        <div className="mb-2 p-2 bg-red-50 rounded-lg border border-red-100">
                            <p className="text-xs text-red-600 text-center">
                                Please select: <span className="font-semibold">{missingRequired.join(', ')}</span>
                            </p>
                        </div>
                    )}

                    <button
                        onClick={handleAddToCart}
                        disabled={!isValid}
                        className={`w-full py-3 rounded-xl font-bold text-white flex items-center justify-center gap-3 transition-all transform ${isValid
                            ? 'bg-senoa-green hover:bg-senoa-green/90 shadow-lg shadow-green-200/50 hover:shadow-xl hover:shadow-green-200/60 active:scale-[0.98]'
                            : 'bg-gray-300 cursor-not-allowed'
                            }`}
                    >
                        <span className="text-sm">Add to Cart</span>
                        <span className="bg-white/20 px-3 py-0.5 rounded-lg text-sm">
                            ₹{totalPrice}
                        </span>
                    </button>
                </div>
            </div>

            <style jsx>{`
                @keyframes slideUp {
                    from {
                        transform: translateY(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateY(0);
                        opacity: 1;
                    }
                }
            `}</style>
        </div>
    );
}
