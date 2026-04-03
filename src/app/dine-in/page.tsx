
'use client';
import { useState, useRef } from 'react';
import Link from 'next/link';
import { Menu, Search, SlidersHorizontal, Instagram, Facebook, Mail, Twitter, X, Info, Linkedin, UtensilsCrossed, Star } from 'lucide-react';
import dynamicImport from 'next/dynamic';

import { useMenu } from '@/hooks/useMenu';
import { useSettings } from '@/contexts/SettingsContext';
import { MenuItem } from '@/components/MenuItem';
import { MenuCategory } from '@/components/MenuCategory';

const SideMenu = dynamicImport(() => import('@/components/SideMenu').then(mod => mod.SideMenu));
const CategoryMenu = dynamicImport(() => import('@/components/CategoryMenu').then(mod => mod.CategoryMenu));
const FilterMenu = dynamicImport(() => import('@/components/FilterMenu').then(mod => mod.FilterMenu));
const FoodItemDetail = dynamicImport(() => import('@/components/FoodItemDetail').then(mod => mod.FoodItemDetail));
const MenuItemSkeleton = dynamicImport(() => import('@/components/MenuItemSkeleton').then(mod => mod.MenuItemSkeleton));
const ClosedNotification = dynamicImport(() => import('@/components/ClosedNotification').then(mod => mod.ClosedNotification));
const FeedbackModal = dynamicImport(() => import('@/components/FeedbackModal').then(mod => mod.FeedbackModal));


export default function FoodMenu() {
    const {
        menuData,
        isLoading,
        searchQuery,
        setSearchQuery,
        appliedFilters,
        setAppliedFilters,
        filteredMenuData
    } = useMenu();

    const { settings } = useSettings();

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
    const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
    const [activeCategory, setActiveCategory] = useState('biryani');
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isFloatingMenuOpen, setIsFloatingMenuOpen] = useState(false);

    const [isDetailViewOpen, setIsDetailViewOpen] = useState(false);
    const [detailViewItems, setDetailViewItems] = useState([]);
    const [initialDetailIndex, setInitialDetailIndex] = useState(0);
    const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);

    const searchInputRef = useRef<HTMLInputElement>(null);

    const handleCategoryClick = (categoryId: string) => {
        setIsFloatingMenuOpen(false);
        // Delay scroll to allow modal to close and body scroll to be re-enabled
        setTimeout(() => {
            const element = document.getElementById(categoryId);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 150);
    };

    const handleItemClick = (categoryItems: any[], itemIndex: number) => {
        setDetailViewItems(categoryItems);
        setInitialDetailIndex(itemIndex);
        setIsDetailViewOpen(true);
    };

    const handleSearchToggle = () => {
        if (isSearchOpen) {
            setSearchQuery('');
        } else {
            setTimeout(() => {
                searchInputRef.current?.focus();
            }, 100);
        }
        setIsSearchOpen(!isSearchOpen);
    };

    const isFilterActive = Object.values(appliedFilters).some(value => value === true);

    return (
        <div className="flex min-h-screen bg-background text-foreground">
            <ClosedNotification />
            <FeedbackModal isOpen={isFeedbackModalOpen} onClose={() => setIsFeedbackModalOpen(false)} />
            <SideMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
            <div className="flex-1 flex flex-col md:pl-80">
                <CategoryMenu
                    isOpen={isCategoryMenuOpen}
                    onClose={() => setIsCategoryMenuOpen(false)}
                    menuData={menuData}
                    activeCategory={activeCategory}
                    setActiveCategory={setActiveCategory}
                />
                <FilterMenu
                    isOpen={isFilterMenuOpen}
                    onClose={() => setIsFilterMenuOpen(false)}
                    applyFilters={setAppliedFilters}
                    initialFilters={appliedFilters}
                />

                <FoodItemDetail
                    isOpen={isDetailViewOpen}
                    onClose={() => setIsDetailViewOpen(false)}
                    items={detailViewItems}
                    initialIndex={initialDetailIndex}
                />

                <header className="p-4 border-b sticky top-0 bg-background z-10">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center md:hidden">
                            <button onClick={() => setIsMenuOpen(true)}>
                                <Menu className="h-6 w-6" />
                            </button>
                            <div className="ml-4 text-xl font-bold">
                                Dine-in Menu
                            </div>
                        </div>
                        <div className="hidden md:block text-2xl font-bold mx-auto">
                            Dine-in Menu
                        </div>
                        <div className="flex items-center space-x-3">
                            {settings?.social_links?.instagram && (
                                <Link href={settings.social_links.instagram} target="_blank" rel="noopener noreferrer"><Instagram className="h-5 w-5" /></Link>
                            )}
                            {settings?.social_links?.facebook && (
                                <Link href={settings.social_links.facebook} target="_blank" rel="noopener noreferrer"><Facebook className="h-5 w-5" /></Link>
                            )}
                            {settings?.social_links?.twitter && (
                                <Link href={settings.social_links.twitter} target="_blank" rel="noopener noreferrer"><Twitter className="h-5 w-5" /></Link>
                            )}
                            {settings?.social_links?.linkedin && (
                                <Link href={settings.social_links.linkedin} target="_blank" rel="noopener noreferrer"><Linkedin className="h-5 w-5" /></Link>
                            )}
                        </div>
                    </div>
                    <div className="flex justify-between items-center h-10">
                        <div className={`transition-all duration-300 flex-shrink-0 flex items-center gap-2 ${isSearchOpen ? 'w-0 opacity-0' : 'w-auto opacity-100'}`}>
                            <button
                                onClick={() => setAppliedFilters({ ...appliedFilters, veg: !appliedFilters.veg })}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all duration-200 ${appliedFilters.veg
                                    ? 'bg-green-50 border-green-500 shadow-sm'
                                    : 'bg-white border-gray-200 hover:bg-gray-50'
                                    }`}
                            >
                                <div className={`w-3.5 h-3.5 border ${appliedFilters.veg ? 'border-green-600' : 'border-gray-400'} flex items-center justify-center rounded-[2px]`}>
                                    <div className={`w-1.5 h-1.5 rounded-full ${appliedFilters.veg ? 'bg-green-600' : 'bg-gray-400'}`} />
                                </div>
                                <span className={`text-[10px] font-bold uppercase tracking-wide ${appliedFilters.veg ? 'text-green-700' : 'text-gray-600'}`}>
                                    Veg Only
                                </span>
                            </button>
                            <button
                                onClick={() => setIsFeedbackModalOpen(true)}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-amber-300 bg-amber-50 hover:bg-amber-100 transition-all duration-200"
                            >
                                <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
                                <span className="text-[10px] font-bold uppercase tracking-wide text-amber-700">
                                    Rate Us
                                </span>
                            </button>
                        </div>

                        <div className="flex items-center justify-end flex-grow min-w-0">
                            <div className={`relative flex items-center justify-end min-w-0 overflow-hidden ${isSearchOpen ? 'flex-grow' : ''}`}>
                                <input
                                    ref={searchInputRef}
                                    type="text"
                                    placeholder="Search..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className={`border rounded-full py-2 pl-10 pr-4 transition-all duration-300 ease-in-out ${isSearchOpen ? 'w-full opacity-100' : 'w-0 opacity-0'}`}
                                />
                                <Search className={`h-5 w-5 absolute left-3 text-muted-foreground transition-opacity duration-300 ${isSearchOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} />
                            </div>
                            <button
                                onClick={handleSearchToggle}
                                className={`p-2 border rounded-full transition-all duration-300 flex-shrink-0 ${isSearchOpen ? 'ml-2' : ''}`}
                            >
                                {isSearchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
                            </button>
                            <div className={`relative transition-all duration-300 flex-shrink-0 ${isSearchOpen ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100 w-auto'}`}>
                                <button onClick={() => setIsFilterMenuOpen(true)} className="p-2 border rounded-full ml-2 relative">
                                    <SlidersHorizontal className={`h-5 w-5 ${isFilterActive ? 'text-blue-600' : ''}`} />
                                    {isFilterActive && <span className="absolute -top-1 -right-1 block h-2 w-2 rounded-full bg-blue-600"></span>}
                                </button>
                            </div>
                        </div>
                    </div>
                </header>

                <main className="p-4">
                    {isLoading ? (
                        <div className="space-y-4">
                            {[...Array(3)].map((_, i) => (
                                <div key={i}>
                                    <div className="h-8 bg-gray-200 rounded w-1/3 mb-4 animate-pulse"></div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                        <MenuItemSkeleton />
                                        <MenuItemSkeleton />
                                        <MenuItemSkeleton />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : filteredMenuData.length > 0 ? (
                        filteredMenuData.map(category => (
                            <MenuCategory key={category.id} id={category.id} title={category.title} defaultOpen={true}>
                                {category.items.map((item, index) => (
                                    <MenuItem
                                        key={item.name}
                                        {...item}
                                        pageType="dine-in"
                                        onClick={() => handleItemClick(category.items, index)}
                                    />
                                ))}
                            </MenuCategory>
                        ))
                    ) : (
                        <div className="text-center py-10">
                            <p className="text-lg font-semibold">No items found</p>
                            <p className="text-muted-foreground">Try searching for something else or clearing your filters.</p>
                        </div>
                    )}

                    <div className="mt-24 text-muted-foreground text-xs">
                        <h3 className="font-semibold text-sm mb-3 text-foreground">Delivery & Order Guidelines</h3>
                        <ul className="list-disc list-outside pl-4 space-y-1">
                            <li>All prices are inclusive of GST.</li>
                            <li>Extra charges for additional items like raita, salad, or any special requests will apply.</li>
                            <li>If you have any food allergies, please inform us before ordering.</li>
                            <li>Please inform the staff about any allergies or dietary restrictions.</li>
                            <li>Hot & fresh food is our priority—please consume immediately for best taste.</li>
                        </ul>
                    </div>
                    <div className="pb-24"></div>
                </main>
                {/* Floating Category Popup */}
                {isFloatingMenuOpen && (
                    <>
                        {/* Backdrop */}
                        <div
                            className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm"
                            onClick={() => setIsFloatingMenuOpen(false)}
                        />
                        {/* Popup */}
                        <div className="fixed z-50 right-4 left-4 md:left-auto md:w-80 bottom-24 bg-white rounded-2xl shadow-2xl overflow-hidden">
                            <div className="max-h-[60vh] overflow-y-auto p-4">
                                {menuData.map((category, index) => (
                                    <button
                                        key={category.id}
                                        onClick={() => handleCategoryClick(category.id)}
                                        className="w-full flex items-center justify-between py-3 px-2 hover:bg-gray-50 rounded-lg transition-colors group"
                                    >
                                        <span className={`font-medium text-left ${index === 0 ? 'text-red-500' : 'text-gray-800'} group-hover:text-senoa-green transition-colors`}>
                                            {category.title}
                                        </span>
                                        <span className={`text-sm font-bold ${index === 0 ? 'text-red-500' : 'text-gray-500'}`}>
                                            {category.items.length}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </>
                )}

                {/* Floating Menu Button */}
                <button
                    onClick={() => setIsFloatingMenuOpen(!isFloatingMenuOpen)}
                    className="fixed bottom-8 right-4 z-50 bg-gray-900 text-white rounded-full px-5 py-3 shadow-xl flex items-center gap-2 hover:bg-black transition-all transform hover:scale-105 duration-200 border border-white/10"
                >
                    {isFloatingMenuOpen ? (
                        <>
                            <X className="h-4 w-4" />
                            <span className="font-bold text-sm uppercase tracking-wide">Close</span>
                        </>
                    ) : (
                        <>
                            <UtensilsCrossed className="h-4 w-4" />
                            <span className="font-bold text-sm uppercase tracking-wide">Menu</span>
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
