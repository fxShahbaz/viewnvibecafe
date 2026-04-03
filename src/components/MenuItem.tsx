
'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Plus, Minus, Image as ImageIcon, Settings } from 'lucide-react';
import type { CartItem, ModifierGroup, AddOn, SelectedModifier } from '@/types';
import { ItemCustomizationModal } from './ItemCustomizationModal';

const VegIcon = ({ className }: { className?: string }) => (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <rect x="0.5" y="0.5" width="11" height="11" rx="1.5" stroke="#4CAF50" />
        <circle cx="6" cy="6" r="3" fill="#4CAF50" />
    </svg>
);

const NonVegIcon = ({ className }: { className?: string }) => (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <rect x="0.5" y="0.5" width="11" height="11" rx="1.5" stroke="#E53935" />
        <circle cx="6" cy="6" r="3" fill="#E53935" />
    </svg>
);

interface Price {
    label?: string;
    price: number;
}

interface MenuItemProps {
    name: string;
    description: string;
    prices: Price[];
    imageUrl: string;
    imageHint: string;
    isVeg?: boolean;
    popular?: boolean;
    mustTry?: boolean;
    isNew?: boolean;
    gst_percent?: number;
    modifiers?: ModifierGroup[];
    addons?: AddOn[];
    cart?: CartItem[];
    updateCart?: (cart: CartItem[]) => void;
    onClick?: () => void;
    pageType: 'dine-in' | 'delivery' | 'take-away';
}


export function MenuItem({
    name,
    description,
    prices = [],
    imageUrl,
    imageHint,
    isVeg = true,
    popular = false,
    mustTry = false,
    isNew = false,
    gst_percent = 5,
    modifiers = [],
    addons = [],
    cart,
    updateCart,
    onClick,
    pageType
}: MenuItemProps) {
    const [isImageLoading, setIsImageLoading] = useState(true);
    const [isCustomizationModalOpen, setIsCustomizationModalOpen] = useState(false);
    const [selectedPriceInfo, setSelectedPriceInfo] = useState<Price | null>(null);

    const showImage = imageUrl && !imageUrl.includes('placehold.co');
    const hasCustomizations = (modifiers?.length > 0 || addons?.length > 0);

    // Generate a unique cart key based on item name and customizations
    const generateCartKey = (
        itemName: string,
        priceLabel: string | undefined,
        selectedModifiers: SelectedModifier[],
        selectedAddons: AddOn[]
    ): string => {
        let key = `${itemName}${priceLabel ? ` (${priceLabel})` : ''}`;

        if (selectedModifiers.length > 0) {
            const modStr = selectedModifiers
                .map(m => `${m.groupName}:${m.selections.map(s => s.name).join('+')}`)
                .join(',');
            key += ` [${modStr}]`;
        }

        if (selectedAddons.length > 0) {
            const addStr = selectedAddons.map(a => a.name).join('+');
            key += ` +{${addStr}}`;
        }

        return key;
    };

    const handleUpdateCart = (itemName: string, price: number, newQuantity: number, selectedModifiers?: SelectedModifier[], selectedAddons?: AddOn[]) => {
        if (!cart || !updateCart) return;

        let updatedCart;
        const existingItemIndex = cart.findIndex(item => item.name === itemName);

        if (newQuantity > 0) {
            if (existingItemIndex > -1) {
                updatedCart = [...cart];
                updatedCart[existingItemIndex].quantity = newQuantity;
            } else {
                updatedCart = [...cart, {
                    name: itemName,
                    quantity: newQuantity,
                    price,
                    gst_percent,
                    imageUrl: imageUrl || '',
                    selectedModifiers,
                    selectedAddOns: selectedAddons
                }];
            }
        } else {
            updatedCart = cart.filter(item => item.name !== itemName);
        }
        updateCart(updatedCart);
    };


    const handleAddClick = (priceInfo: Price) => {
        if (hasCustomizations) {
            setSelectedPriceInfo(priceInfo);
            setIsCustomizationModalOpen(true);
        } else {
            // No customizations, add directly to cart
            const itemName = `${name}${priceInfo.label ? ` (${priceInfo.label})` : ''}`;
            handleUpdateCart(itemName, priceInfo.price, 1);
        }
    };

    const handleCustomizationComplete = (
        selectedModifiers: SelectedModifier[],
        selectedAddons: AddOn[],
        totalPrice: number
    ) => {
        if (!selectedPriceInfo) return;

        const cartKey = generateCartKey(name, selectedPriceInfo.label, selectedModifiers, selectedAddons);
        handleUpdateCart(cartKey, totalPrice, 1, selectedModifiers, selectedAddons);
    };

    const renderAddToCart = (priceInfo: Price, index: number) => {
        if (priceInfo.price <= 0) return null;

        const baseItemName = `${name}${priceInfo.label ? ` (${priceInfo.label})` : ''}`;

        // Find all cart items that start with this base name
        const matchingCartItems = cart?.filter(item => item.name.startsWith(baseItemName)) || [];
        const totalQuantity = matchingCartItems.reduce((sum, item) => sum + item.quantity, 0);

        return (
            <div key={index} className="flex justify-between items-center mt-2">
                <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm">{priceInfo.label ? `${priceInfo.label}: ` : ''}₹{priceInfo.price}</p>
                    {hasCustomizations && (
                        <span className="text-[9px] text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded font-medium">
                            Customizable
                        </span>
                    )}
                </div>
                {totalQuantity === 0 ? (
                    <button
                        onClick={() => handleAddClick(priceInfo)}
                        className="text-sm font-bold text-senoa-green border border-senoa-green rounded-md px-4 py-1 hover:bg-green-50 transition-colors"
                    >
                        ADD
                    </button>
                ) : (
                    <div className="flex items-center">
                        {hasCustomizations ? (
                            // For items with customizations, show A UNIFIED pill
                            <div className="flex items-center bg-green-50 rounded-md">
                                <button
                                    onClick={() => {
                                        const matchingItem = matchingCartItems[0];
                                        if (matchingItem) {
                                            handleUpdateCart(matchingItem.name, matchingItem.price, matchingItem.quantity - 1);
                                        }
                                    }}
                                    className="text-senoa-green px-2 py-1 hover:bg-green-100 transition-colors rounded-l-md"
                                >
                                    <Minus size={16} />
                                </button>
                                <span className="font-bold text-senoa-green px-2 text-sm">{totalQuantity}</span>
                                <button
                                    onClick={() => handleAddClick(priceInfo)}
                                    className="text-senoa-green px-2 py-1 hover:bg-green-100 transition-colors rounded-r-md"
                                >
                                    <Plus size={16} />
                                </button>
                            </div>
                        ) : (
                            // For simple items, show +/- controls with spacing (legacy look)
                            <div className="flex items-center space-x-2">
                                <button
                                    onClick={() => handleUpdateCart(baseItemName, priceInfo.price, totalQuantity - 1)}
                                    className="text-senoa-green hover:bg-green-50 rounded p-0.5 transition-colors"
                                >
                                    <Minus size={16} />
                                </button>
                                <span className="font-bold text-senoa-green">{totalQuantity}</span>
                                <button
                                    onClick={() => handleUpdateCart(baseItemName, priceInfo.price, totalQuantity + 1)}
                                    className="text-senoa-green hover:bg-green-50 rounded p-0.5 transition-colors"
                                >
                                    <Plus size={16} />
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        );
    };

    const priceString = (prices || []).filter(p => p.price > 0).map(p => `${p.label ? p.label + ': ' : ''}₹${p.price}`).join(' / ');
    const isClickable = pageType === 'dine-in';

    return (
        <>
            <div
                id={`item-${name.replace(/\s+/g, '-').toLowerCase()}`}
                className={`flex bg-white rounded-lg shadow-sm relative scroll-mt-28 transition-shadow ${isClickable ? 'cursor-pointer hover:shadow-lg' : 'hover:shadow-md'}`}
                onClick={isClickable ? onClick : undefined}
            >
                {isVeg ? <VegIcon className="absolute top-2 right-2" /> : <NonVegIcon className="absolute top-2 right-2" />}

                <div className="flex w-full">
                    {showImage && (
                        <div className="relative w-28 h-28 flex-shrink-0 aspect-square">
                            {isImageLoading && (
                                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-100 via-gray-50 to-gray-100 rounded-l-lg overflow-hidden">
                                    {/* Animated gradient overlay */}
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-50 animate-shimmer"></div>
                                    {/* Food icon */}
                                    <div className="relative flex flex-col items-center gap-1">
                                        <ImageIcon className="h-8 w-8 text-gray-300" />
                                        <div className="flex gap-1">
                                            <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                            <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                            <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <Image
                                src={imageUrl}
                                alt={name}
                                width={150}
                                height={150}
                                className={`object-cover h-full w-full rounded-l-lg transition-opacity duration-300 ${isImageLoading ? 'opacity-0' : 'opacity-100'}`}
                                data-ai-hint={imageHint}
                                onLoad={() => setIsImageLoading(false)}
                                onError={() => setIsImageLoading(false)}
                            />
                        </div>
                    )}
                    <div className={`p-3 flex flex-col justify-between flex-grow ${!showImage ? 'rounded-lg' : 'rounded-r-lg'}`}>
                        <div>
                            <h3 className="font-bold text-base pr-4">{name}</h3>
                            <div className="flex items-center space-x-2 my-1">
                                {isNew && <span className="relative overflow-hidden inline-block bg-blue-600 text-white text-[10px] font-bold px-2 py-1 rounded-md shimmer-overlay">NEW</span>}
                                {popular && <span className="relative overflow-hidden inline-block bg-orange-500 text-white text-[10px] font-bold px-2 py-1 rounded-md shimmer-overlay">POPULAR</span>}
                                {mustTry && <span className="relative overflow-hidden inline-block bg-yellow-500 text-white text-[10px] font-bold px-2 py-1 rounded-md shimmer-overlay">MUST TRY</span>}
                            </div>
                            {description && <p className="text-muted-foreground text-[11px] mt-1">{description}</p>}
                        </div>
                        <div>
                            {pageType === 'dine-in' ? (
                                <p className="font-semibold text-sm mt-2">{priceString}</p>
                            ) : (
                                (prices || []).map(renderAddToCart)
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Customization Modal */}
            {selectedPriceInfo && (
                <ItemCustomizationModal
                    isOpen={isCustomizationModalOpen}
                    onClose={() => setIsCustomizationModalOpen(false)}
                    itemName={name}
                    basePrice={selectedPriceInfo.price}
                    priceLabel={selectedPriceInfo.label}
                    modifiers={modifiers || []}
                    addons={addons || []}
                    gst_percent={gst_percent}
                    onAddToCart={handleCustomizationComplete}
                />
            )}
        </>
    );
};
