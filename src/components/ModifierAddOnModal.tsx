'use client';

import { useState, useEffect } from 'react';
import { X, Plus, Trash2, GripVertical } from 'lucide-react';
import type { ModifierGroup, ModifierOption, AddOn } from '@/types';
import { useDisableScroll } from '@/hooks/useDisableScroll';

interface ModifierAddOnModalProps {
    isOpen: boolean;
    onClose: () => void;
    itemName: string;
    initialModifiers: ModifierGroup[];
    initialAddOns: AddOn[];
    onSave: (modifiers: ModifierGroup[], addons: AddOn[]) => void;
}

export function ModifierAddOnModal({
    isOpen,
    onClose,
    itemName,
    initialModifiers,
    initialAddOns,
    onSave
}: ModifierAddOnModalProps) {
    useDisableScroll(isOpen);
    const [modifiers, setModifiers] = useState<ModifierGroup[]>([]);
    const [addons, setAddons] = useState<AddOn[]>([]);

    useEffect(() => {
        if (isOpen) {
            setModifiers(initialModifiers || []);
            setAddons(initialAddOns || []);
        }
    }, [isOpen, initialModifiers, initialAddOns]);

    if (!isOpen) return null;

    // Modifier Group handlers
    const addModifierGroup = () => {
        setModifiers([{
            name: '',
            required: false,
            multiSelect: false,
            options: [{ name: '', price: 0 }]
        }, ...modifiers]);
    };

    const removeModifierGroup = (index: number) => {
        setModifiers(modifiers.filter((_, i) => i !== index));
    };

    const updateModifierGroup = (index: number, field: keyof ModifierGroup, value: any) => {
        const updated = [...modifiers];
        (updated[index] as any)[field] = value;
        setModifiers(updated);
    };

    const addModifierOption = (groupIndex: number) => {
        const updated = [...modifiers];
        updated[groupIndex].options.push({ name: '', price: 0 });
        setModifiers(updated);
    };

    const removeModifierOption = (groupIndex: number, optionIndex: number) => {
        const updated = [...modifiers];
        updated[groupIndex].options = updated[groupIndex].options.filter((_, i) => i !== optionIndex);
        setModifiers(updated);
    };

    const updateModifierOption = (groupIndex: number, optionIndex: number, field: keyof ModifierOption, value: any) => {
        const updated = [...modifiers];
        (updated[groupIndex].options[optionIndex] as any)[field] = field === 'price' ? (parseFloat(value) || 0) : value;
        setModifiers(updated);
    };

    // Add-on handlers
    const addAddon = () => {
        setAddons([{ name: '', price: 0 }, ...addons]);
    };

    const removeAddon = (index: number) => {
        setAddons(addons.filter((_, i) => i !== index));
    };

    const updateAddon = (index: number, field: keyof AddOn, value: any) => {
        const updated = [...addons];
        (updated[index] as any)[field] = field === 'price' ? (parseFloat(value) || 0) : value;
        setAddons(updated);
    };

    const handleSave = () => {
        // Filter out empty entries
        const cleanModifiers = modifiers
            .filter(m => m.name.trim())
            .map(m => ({
                ...m,
                options: m.options.filter(o => o.name.trim())
            }))
            .filter(m => m.options.length > 0);

        const cleanAddons = addons.filter(a => a.name.trim());

        onSave(cleanModifiers, cleanAddons);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div
                className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">Customize Options</h2>
                        <p className="text-sm text-gray-500">{itemName}</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-lg transition-colors">
                        <X className="h-5 w-5 text-gray-500" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Modifier Groups Section */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="font-semibold text-gray-800">Modifier Groups</h3>
                            <button
                                onClick={addModifierGroup}
                                className="text-sm font-medium text-senoa-green hover:text-senoa-green-dark flex items-center gap-1"
                            >
                                <Plus className="h-4 w-4" /> Add Group
                            </button>
                        </div>
                        <p className="text-xs text-gray-500 mb-4">
                            Modifiers let customers choose options like spreads, sizes, or cooking preferences.
                        </p>

                        {modifiers.length === 0 ? (
                            <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                                <p className="text-sm text-gray-400">No modifier groups added</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {modifiers.map((group, groupIndex) => (
                                    <div key={groupIndex} className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                                        <div className="flex items-start gap-3 mb-3">
                                            <GripVertical className="h-5 w-5 text-gray-300 mt-2 flex-shrink-0" />
                                            <div className="flex-1 space-y-3">
                                                <input
                                                    type="text"
                                                    value={group.name}
                                                    onChange={(e) => updateModifierGroup(groupIndex, 'name', e.target.value)}
                                                    placeholder="Group name (e.g., Spread, Size)"
                                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-senoa-green focus:border-transparent outline-none"
                                                />
                                                <div className="flex flex-wrap gap-4">
                                                    <label className="flex items-center gap-2 cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={group.required}
                                                            onChange={(e) => updateModifierGroup(groupIndex, 'required', e.target.checked)}
                                                            className="w-4 h-4 rounded border-gray-300 text-senoa-green focus:ring-senoa-green"
                                                        />
                                                        <span className="text-sm text-gray-600">Required</span>
                                                    </label>
                                                    <label className="flex items-center gap-2 cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={group.multiSelect}
                                                            onChange={(e) => updateModifierGroup(groupIndex, 'multiSelect', e.target.checked)}
                                                            className="w-4 h-4 rounded border-gray-300 text-senoa-green focus:ring-senoa-green"
                                                        />
                                                        <span className="text-sm text-gray-600">Allow Multiple</span>
                                                    </label>
                                                </div>

                                                {/* Options */}
                                                <div className="space-y-2 pt-2 border-t border-gray-200">
                                                    <p className="text-xs font-medium text-gray-500">Options:</p>
                                                    {group.options.map((option, optionIndex) => (
                                                        <div key={optionIndex} className="flex items-center gap-2">
                                                            <input
                                                                type="text"
                                                                value={option.name}
                                                                onChange={(e) => updateModifierOption(groupIndex, optionIndex, 'name', e.target.value)}
                                                                placeholder="Option name"
                                                                className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:ring-1 focus:ring-senoa-green outline-none"
                                                            />
                                                            <div className="flex items-center bg-white border border-gray-200 rounded-lg px-2 py-1.5">
                                                                <span className="text-gray-400 text-sm">₹</span>
                                                                <input
                                                                    type="number"
                                                                    value={option.price || ''}
                                                                    onChange={(e) => updateModifierOption(groupIndex, optionIndex, 'price', e.target.value)}
                                                                    placeholder="0"
                                                                    className="w-16 text-sm border-none p-0 focus:ring-0 outline-none"
                                                                />
                                                            </div>
                                                            {group.options.length > 1 && (
                                                                <button
                                                                    onClick={() => removeModifierOption(groupIndex, optionIndex)}
                                                                    className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                                                                >
                                                                    <X className="h-4 w-4" />
                                                                </button>
                                                            )}
                                                        </div>
                                                    ))}
                                                    <button
                                                        onClick={() => addModifierOption(groupIndex)}
                                                        className="text-xs text-senoa-green hover:text-senoa-green-dark flex items-center gap-1 mt-1"
                                                    >
                                                        <Plus className="h-3 w-3" /> Add Option
                                                    </button>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => removeModifierGroup(groupIndex)}
                                                className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Add-ons Section */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="font-semibold text-gray-800">Add-ons</h3>
                            <button
                                onClick={addAddon}
                                className="text-sm font-medium text-senoa-green hover:text-senoa-green-dark flex items-center gap-1"
                            >
                                <Plus className="h-4 w-4" /> Add Item
                            </button>
                        </div>
                        <p className="text-xs text-gray-500 mb-4">
                            Optional extras customers can add to their order.
                        </p>

                        {addons.length === 0 ? (
                            <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                                <p className="text-sm text-gray-400">No add-ons added</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {addons.map((addon, index) => (
                                    <div key={index} className="flex items-center gap-2 bg-gray-50 rounded-lg p-3 border border-gray-200">
                                        <GripVertical className="h-4 w-4 text-gray-300 flex-shrink-0" />
                                        <input
                                            type="text"
                                            value={addon.name}
                                            onChange={(e) => updateAddon(index, 'name', e.target.value)}
                                            placeholder="Add-on name"
                                            className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:ring-1 focus:ring-senoa-green outline-none bg-white"
                                        />
                                        <div className="flex items-center bg-white border border-gray-200 rounded-lg px-2 py-1.5">
                                            <span className="text-gray-400 text-sm">₹</span>
                                            <input
                                                type="number"
                                                value={addon.price || ''}
                                                onChange={(e) => updateAddon(index, 'price', e.target.value)}
                                                placeholder="0"
                                                className="w-16 text-sm border-none p-0 focus:ring-0 outline-none"
                                            />
                                        </div>
                                        <button
                                            onClick={() => removeAddon(index)}
                                            className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-200 rounded-lg transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-6 py-2 text-sm font-semibold bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
                    >
                        Save Changes
                    </button>
                </div>
            </div>
        </div>
    );
}
