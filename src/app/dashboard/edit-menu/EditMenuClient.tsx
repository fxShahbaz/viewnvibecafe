
'use client';



import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LogOut, PlusCircle, Trash2, Edit, Save, X, ChevronDown, ChevronUp, Image as ImageIcon, IndianRupee, BookOpen, GripVertical, Plus, Minus, Link as LinkIcon, Percent, Phone, ShieldAlert, RefreshCw, Loader2, Settings, Search, Music, Download } from 'lucide-react';
import Image from 'next/image';
import { supabase, signOut } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import nextDynamic from 'next/dynamic';
import { EditMenuPageSkeleton } from '@/components/skeletons/EditMenuPageSkeleton';
import { Upload } from 'lucide-react';
import { useScrollVisibility } from '@/hooks/useScrollVisibility';
import { useQuery } from '@tanstack/react-query';

const ConfirmationModal = nextDynamic(() => import('@/components/ConfirmationModal').then(mod => mod.ConfirmationModal));
const BulkMenuUploadModal = nextDynamic(() => import('@/components/BulkMenuUploadModal').then(mod => mod.BulkMenuUploadModal));
const ModifierAddOnModal = nextDynamic(() => import('@/components/ModifierAddOnModal').then(mod => mod.ModifierAddOnModal));

import type { ModifierGroup, AddOn } from '@/types';


interface Price {
    label: string;
    price: number | '';
}

interface MenuItem {
    name: string;
    description: string;
    prices: Price[];
    imageUrl: string;
    imageHint: string;
    isVeg: boolean;
    popular: boolean;
    mustTry: boolean;
    isNew: boolean;
    gst_percent: number | '';
    modifiers?: ModifierGroup[];
    addons?: AddOn[];
}

interface MenuCategory {
    id: string;
    title: string;
    items: MenuItem[];
}


const ImageUrlModal = ({ isOpen, onClose, onSave }) => {
    const [url, setUrl] = useState('');

    useEffect(() => {
        if (!isOpen) setUrl('');
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSave = () => {
        onSave(url);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-sm" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b">
                    <h2 className="text-lg font-bold">Set Image URL</h2>
                </div>
                <div className="p-4 space-y-3">
                    <input
                        type="text"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="Paste image URL here..."
                        className="w-full border rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none"
                    />
                </div>
                <div className="p-4 flex justify-end space-x-2 bg-gray-50 rounded-b-lg">
                    <button onClick={onClose} className="px-4 py-2 text-sm font-semibold rounded-md border hover:bg-gray-100">Cancel</button>
                    <button onClick={handleSave} className="px-4 py-2 text-sm font-semibold rounded-md bg-senoa-green text-white hover:bg-senoa-green-dark">Save URL</button>
                </div>
            </div>
        </div>
    );
};


// Drag and drop is not implemented, GripVertical is for visual cue.

const AccessDenied = () => (
    <div className="flex flex-col items-center justify-center min-h-[50vh] bg-gray-50 text-center p-4">
        <ShieldAlert className="h-16 w-16 text-red-500 mb-4" />
        <h1 className="text-2xl font-bold text-gray-800">Access Denied</h1>
        <p className="text-muted-foreground mt-2">You do not have permission to view this page.</p>
        <p className="text-xs text-muted-foreground mt-1">Please contact the administrator if you believe this is an error.</p>
        <button onClick={() => signOut()} className="mt-6 flex items-center space-x-2 text-sm font-semibold px-4 py-2 rounded-lg bg-gray-200 text-gray-800 hover:bg-gray-300 transition-colors">
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
        </button>
    </div>
);


const EditMenuPage = () => {
    const isFloatingButtonVisible = useScrollVisibility();
    const router = useRouter();
    const { user, loading } = useAuth();
    // Using isQueryLoading from useQuery instead of custom isLoading state
    const [menuData, setMenuData] = useState<MenuCategory[]>([]);
    const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({});

    const [searchQuery, setSearchQuery] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
    const [confirmationModalProps, setConfirmationModalProps] = useState({
        title: '',
        message: '',
        onConfirm: () => { },
        confirmText: 'Confirm',
        cancelText: 'Cancel'
    });

    const [isImageUrlModalOpen, setIsImageUrlModalOpen] = useState(false);
    const [isBulkUploadModalOpen, setIsBulkUploadModalOpen] = useState(false);
    const [imageUrlTarget, setImageUrlTarget] = useState<{ categoryId: string; itemIndex: number } | null>(null);
    const [uploadingItems, setUploadingItems] = useState<Record<string, boolean>>({});

    // Modifier/Add-on Modal State
    const [isModifierModalOpen, setIsModifierModalOpen] = useState(false);
    const [modifierModalTarget, setModifierModalTarget] = useState<{ categoryId: string; itemIndex: number } | null>(null);

    // Filter menu data based on search
    const filteredMenuData = menuData.map(category => {
        // If category title matches search, return all items
        if (category.title.toLowerCase().includes(searchQuery.toLowerCase())) {
            return category;
        }

        // Otherwise filter items
        const filteredItems = category.items.filter(item =>
            item.name.toLowerCase().includes(searchQuery.toLowerCase())
        );

        // Return category only if it has matching items
        return {
            ...category,
            items: filteredItems
        };
    }).filter(category =>
        // Keep category if title matched OR if it has matching items
        category.title.toLowerCase().includes(searchQuery.toLowerCase()) || category.items.length > 0
    );

    // Update open categories when searching
    useEffect(() => {
        if (searchQuery) {
            const allIds = filteredMenuData.map(c => c.id);
            const openState = allIds.reduce((acc, id) => ({ ...acc, [id]: true }), {});
            setOpenCategories(openState);
        }
    }, [searchQuery]);





    const handleBulkData = (newCategories: MenuCategory[]) => {
        setMenuData(prevData => {
            const updatedData = [...prevData];

            newCategories.forEach(newCat => {
                const existingCatIndex = updatedData.findIndex(
                    c => c.title.toLowerCase().trim() === newCat.title.toLowerCase().trim()
                );

                if (existingCatIndex > -1) {
                    // Merge items
                    updatedData[existingCatIndex] = {
                        ...updatedData[existingCatIndex],
                        items: [...updatedData[existingCatIndex].items, ...newCat.items]
                    };
                    // Ensure the category is open so user sees changes
                    setOpenCategories(prev => ({ ...prev, [updatedData[existingCatIndex].id]: true }));
                } else {
                    // Add new category
                    updatedData.push(newCat);
                    setOpenCategories(prev => ({ ...prev, [newCat.id]: true }));
                }
            });

            return updatedData;
        });

        showConfirmationModal({
            title: 'Upload Successful',
            message: `Successfully imported items from Excel. Please review and click "Save All" to persist changes to the database.`,
            onConfirm: () => setIsConfirmationModalOpen(false),
            confirmText: 'OK',
            cancelText: null
        });
    };



    const showConfirmationModal = (props) => {
        setConfirmationModalProps(props);
        setIsConfirmationModalOpen(true);
    };

    const { data: fetchedMenuData, isLoading: isQueryLoading, isFetching } = useQuery({
        queryKey: ['menu'],
        queryFn: async () => {
            console.log('[EditMenuPage] Fetching menu data...');
            const start = performance.now();
            const { data, error } = await supabase
                .from('menu')
                .select('*')
                .order('title', { ascending: true });

            if (error) {
                console.error('[EditMenuPage] Fetch error:', error);
                throw error;
            }
            console.log(`[EditMenuPage] Fetch completed in ${(performance.now() - start).toFixed(2)}ms`, data?.length);
            return (data || []).map(item => ({
                id: item.id,
                title: item.title,
                items: item.items || []
            })) as MenuCategory[];
        },
        enabled: !!user,
        staleTime: 60 * 1000,
    });

    useEffect(() => {
        // Sync local state when data is fetched (including empty arrays)
        if (fetchedMenuData !== undefined) {
            console.log('[EditMenuPage] Syncing local state with fetched data');
            setMenuData(fetchedMenuData);
            // Initially open all categories only if not already set (to preserve state on re-focus)
            if (fetchedMenuData.length > 0 && Object.keys(openCategories).length === 0) {
                const allOpen = fetchedMenuData.reduce((acc, category) => {
                    acc[category.id] = true;
                    return acc;
                }, {} as Record<string, boolean>);
                setOpenCategories(allOpen);
            }
        }
    }, [fetchedMenuData]);

    useEffect(() => {
        console.log('[EditMenuPage] Loading State:', {
            authLoading: loading,
            hasUser: !!user,
            isQueryLoading,
            isFetching,
            menuDataLength: menuData.length
        });

        if (!loading && !user) {
            console.log('[EditMenuPage] Redirecting to login...');
            router.push('/dashboard/login');
        }
    }, [user, loading, router, isQueryLoading, isFetching, menuData.length]);

    const handleLogout = async () => {
        await signOut();
        router.push('/dashboard/login');
    };

    const handleAddNewCategory = () => {
        setSearchQuery('');
        const newCategory: MenuCategory = {
            id: `category-${Date.now()}`,
            title: 'New Category',
            items: [],
        };
        setMenuData([newCategory, ...menuData]);
        setOpenCategories(prev => ({ ...prev, [newCategory.id]: true }));
    }

    const handleCategoryToggle = (categoryId: string) => {
        setOpenCategories(prev => ({ ...prev, [categoryId]: !prev[categoryId] }));
    };

    const handleCategoryTitleChange = (categoryId: string, newTitle: string) => {
        const updatedMenuData = menuData.map(cat => {
            if (cat.id === categoryId) {
                return { ...cat, title: newTitle };
            }
            return cat;
        });
        setMenuData(updatedMenuData);
    };

    const confirmRemoveCategory = (categoryId: string) => {
        showConfirmationModal({
            title: 'Delete Category',
            message: 'Are you sure you want to delete this entire category and all its items? This action cannot be undone.',
            onConfirm: () => removeCategory(categoryId),
            confirmText: 'Delete'
        });
    }

    const removeCategory = (categoryId: string) => {
        const updatedMenuData = menuData.filter(cat => cat.id !== categoryId);
        setMenuData(updatedMenuData);
    };


    const handleItemChange = (categoryId: string, itemIndex: number, field: keyof MenuItem, value: any) => {
        setMenuData(prevMenuData => {
            const updatedMenuData = [...prevMenuData];
            const categoryIndex = updatedMenuData.findIndex(cat => cat.id === categoryId);
            if (categoryIndex !== -1) {
                const updatedItems = [...updatedMenuData[categoryIndex].items];
                const itemToUpdate = { ...updatedItems[itemIndex] };
                (itemToUpdate[field] as any) = value;
                updatedItems[itemIndex] = itemToUpdate;
                updatedMenuData[categoryIndex] = { ...updatedMenuData[categoryIndex], items: updatedItems };
                return updatedMenuData;
            }
            return prevMenuData;
        });
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, categoryId: string, itemIndex: number) => {
        const file = e.target.files?.[0];
        if (file) {
            const uploadKey = `${categoryId}-${itemIndex}`;
            setUploadingItems(prev => ({ ...prev, [uploadKey]: true }));

            try {
                const fileExt = file.name.split('.').pop();
                const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
                const filePath = `menu/${fileName}`;

                const { error: uploadError } = await supabase.storage
                    .from('menu-images')
                    .upload(filePath, file);

                if (uploadError) throw uploadError;

                const { data: { publicUrl } } = supabase.storage
                    .from('menu-images')
                    .getPublicUrl(filePath);

                handleItemChange(categoryId, itemIndex, 'imageUrl', publicUrl);
            } catch (error) {
                console.error('Error uploading image:', error);
                alert('Failed to upload image. Please try again.');
            } finally {
                setUploadingItems(prev => ({ ...prev, [uploadKey]: false }));
            }
        }
    };

    const openImageUrlModal = (categoryId: string, itemIndex: number) => {
        setImageUrlTarget({ categoryId, itemIndex });
        setIsImageUrlModalOpen(true);
    };

    const handleImageUrlSave = (url: string) => {
        if (imageUrlTarget && url) {
            handleItemChange(imageUrlTarget.categoryId, imageUrlTarget.itemIndex, 'imageUrl', url);
        }
    };

    const handlePriceChange = (categoryId: string, itemIndex: number, priceIndex: number, field: keyof Price, value: any) => {
        const updatedMenuData = [...menuData];
        const categoryIndex = updatedMenuData.findIndex(cat => cat.id === categoryId);
        if (field === 'price') {
            updatedMenuData[categoryIndex].items[itemIndex].prices[priceIndex][field] = value === '' ? '' : parseFloat(value) || 0;
        } else {
            updatedMenuData[categoryIndex].items[itemIndex].prices[priceIndex][field] = value;
        }
        setMenuData(updatedMenuData);
    }

    const handlePriceBlur = (categoryId: string, itemIndex: number, priceIndex: number, field: string) => {
        const updatedMenuData = [...menuData];
        const categoryIndex = updatedMenuData.findIndex(cat => cat.id === categoryId);
        if (field === 'price') {
            const price = updatedMenuData[categoryIndex].items[itemIndex].prices[priceIndex].price;
            if (price === '') {
                updatedMenuData[categoryIndex].items[itemIndex].prices[priceIndex].price = 0;
                setMenuData(updatedMenuData);
            }
        } else if (field === 'gst_percent') {
            const gst = updatedMenuData[categoryIndex].items[itemIndex].gst_percent;
            if (gst === '') {
                updatedMenuData[categoryIndex].items[itemIndex].gst_percent = 5; // default to 5%
                setMenuData(updatedMenuData);
            }
        }
    }


    const addPriceOption = (categoryId: string, itemIndex: number) => {
        const updatedMenuData = [...menuData];
        const categoryIndex = updatedMenuData.findIndex(cat => cat.id === categoryId);
        updatedMenuData[categoryIndex].items[itemIndex].prices.push({ label: '', price: 0 });
        setMenuData(updatedMenuData);
    };

    const removePriceOption = (categoryId: string, itemIndex: number, priceIndex: number) => {
        const updatedMenuData = [...menuData];
        const categoryIndex = updatedMenuData.findIndex(cat => cat.id === categoryId);
        updatedMenuData[categoryIndex].items[itemIndex].prices.splice(priceIndex, 1);
        setMenuData(updatedMenuData);
    };

    const addNewItem = (categoryId: string) => {
        setSearchQuery('');
        const newItem: MenuItem = {
            name: 'New Item',
            description: '',
            prices: [{ label: 'Price', price: 0 }],
            imageUrl: 'https://placehold.co/150x150.webp',
            imageHint: 'new item',
            isVeg: true,
            popular: false,
            mustTry: false,
            isNew: false,
            gst_percent: 5,
            modifiers: [],
            addons: [],
        };
        const updatedMenuData = menuData.map(cat => {
            if (cat.id === categoryId) {
                return { ...cat, items: [...cat.items, newItem] };
            }
            return cat;
        });
        setMenuData(updatedMenuData);
    };

    // Modifier/Add-on Modal handlers
    const openModifierModal = (categoryId: string, itemIndex: number) => {
        setModifierModalTarget({ categoryId, itemIndex });
        setIsModifierModalOpen(true);
    };

    const handleModifierSave = (modifiers: ModifierGroup[], addons: AddOn[]) => {
        if (modifierModalTarget) {
            handleItemChange(modifierModalTarget.categoryId, modifierModalTarget.itemIndex, 'modifiers', modifiers);
            handleItemChange(modifierModalTarget.categoryId, modifierModalTarget.itemIndex, 'addons', addons);
        }
    };

    const removeItem = (categoryId: string, itemIndex: number) => {
        const updatedMenuData = menuData.map(cat => {
            if (cat.id === categoryId) {
                const updatedItems = cat.items.filter((_, index) => index !== itemIndex);
                return { ...cat, items: updatedItems };
            }
            return cat;
        });
        setMenuData(updatedMenuData);
    };

    const confirmSaveChanges = () => {
        showConfirmationModal({
            title: 'Save Menu Changes',
            message: 'Are you sure you want to save these changes? This will update the menu across the entire website.',
            onConfirm: saveChanges,
            confirmText: 'Save'
        });
    };

    const saveChanges = async () => {
        setIsSaving(true);
        try {
            // Get existing menu IDs from database
            const { data: existingData, error: fetchError } = await supabase
                .from('menu')
                .select('id');

            if (fetchError) throw fetchError;

            const existingIds = new Set(existingData?.map(d => d.id) || []);
            const currentIds = new Set(menuData.map(c => c.id));

            // Delete categories that are no longer in the local state
            const idsToDelete = Array.from(existingIds).filter(id => !currentIds.has(id as string));
            if (idsToDelete.length > 0) {
                const { error: deleteError } = await supabase
                    .from('menu')
                    .delete()
                    .in('id', idsToDelete);
                if (deleteError) throw deleteError;
            }

            // Upsert all categories from local state
            for (const category of menuData) {
                const { id, ...categoryData } = category;
                // Ensure all prices are numbers before saving
                categoryData.items.forEach(item => {
                    item.prices = item.prices.map(p => ({ ...p, price: parseFloat(p.price as any) || 0 }));
                    item.gst_percent = parseFloat(item.gst_percent as any) || 5;
                });

                // Check if this is a new category by checking if ID is NOT a valid UUID
                // UUID format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
                const isValidUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

                if (!isValidUUID) {
                    // Insert new category (ID is temporary, let database generate UUID)
                    const { error: insertError } = await supabase
                        .from('menu')
                        .insert([{ title: categoryData.title, items: categoryData.items }]);
                    if (insertError) throw insertError;
                } else {
                    // Update existing category
                    const { error: updateError } = await supabase
                        .from('menu')
                        .update({ title: categoryData.title, items: categoryData.items })
                        .eq('id', id);
                    if (updateError) throw updateError;
                }
            }

            // Refetch to get proper IDs for newly created categories
            const { data: refreshedData } = await supabase
                .from('menu')
                .select('*')
                .order('title', { ascending: true });

            if (refreshedData) {
                const refreshedMenu = refreshedData.map(item => ({
                    id: item.id,
                    title: item.title,
                    items: item.items || []
                })) as MenuCategory[];
                setMenuData(refreshedMenu);
            }

            showConfirmationModal({
                title: 'Success',
                message: 'Menu changes have been saved successfully!',
                onConfirm: () => {
                    setIsConfirmationModalOpen(false);
                },
                confirmText: 'OK',
                cancelText: null
            });
        } catch (error: any) {
            console.error("Error saving menu:", error);
            const errorMessage = error?.message || error?.details || 'An unknown error occurred';
            showConfirmationModal({
                title: 'Error',
                message: `Failed to save menu: ${errorMessage}`,
                onConfirm: () => setIsConfirmationModalOpen(false),
                confirmText: 'OK',
                cancelText: null
            });
        } finally {
            setIsSaving(false);
        }
    };

    const renderContent = () => {
        if (loading || isQueryLoading) {
            return <EditMenuPageSkeleton />;
        }
        // If no user is logged in, redirect to login
        if (!user) {
            router.push('/dashboard/login');
            return <EditMenuPageSkeleton />;
        }
        // If user is logged in but not authorized
        if (!['team.celvix@gmail.com', 'viewnvibecafe@gmail.com'].includes(user.email || '')) {
            return <AccessDenied />;
        }
        return (
            <main className="p-4 sm:p-6 lg:p-8">
                {/* Saving Overlay */}
                {isSaving && (
                    <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center">
                        <div className="bg-white rounded-2xl p-8 flex flex-col items-center shadow-2xl animate-in zoom-in duration-200">
                            <div className="relative w-16 h-16 mb-4">
                                <div className="absolute inset-0 border-4 border-gray-100 rounded-full"></div>
                                <div className="absolute inset-0 border-4 border-senoa-green rounded-full border-t-transparent animate-spin"></div>
                            </div>
                            <h3 className="text-xl font-bold text-gray-900">Saving Changes...</h3>
                            <p className="text-gray-500 text-sm mt-2">Please wait while we update your menu.</p>
                        </div>
                    </div>
                )}

                <div className="max-w-5xl mx-auto">
                    {/* Page Header */}
                    <div className="flex flex-col gap-6 mb-8">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 bg-gray-900 rounded-xl">
                                    <BookOpen className="h-5 w-5 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Edit Menu</h1>
                                    <p className="text-sm text-gray-500">Manage your menu categories and items</p>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => {
                                        // Create CSV content for Excel
                                        const headers = ['Category', 'Item Name', 'Description', 'Price Label', 'Price', 'Veg', 'Popular', 'Must Try', 'New', 'GST %', 'Image URL'];
                                        const rows: string[][] = [];

                                        menuData.forEach(category => {
                                            category.items.forEach(item => {
                                                if (item.prices && item.prices.length > 0) {
                                                    item.prices.forEach((price, idx) => {
                                                        rows.push([
                                                            idx === 0 ? category.title : '',
                                                            idx === 0 ? item.name : '',
                                                            idx === 0 ? (item.description || '').replace(/"/g, '""') : '',
                                                            price.label || 'Default',
                                                            String(price.price || 0),
                                                            idx === 0 ? (item.isVeg ? 'Yes' : 'No') : '',
                                                            idx === 0 ? (item.popular ? 'Yes' : 'No') : '',
                                                            idx === 0 ? (item.mustTry ? 'Yes' : 'No') : '',
                                                            idx === 0 ? (item.isNew ? 'Yes' : 'No') : '',
                                                            idx === 0 ? String(item.gst_percent || 5) : '',
                                                            idx === 0 ? (item.imageUrl || '') : ''
                                                        ]);
                                                    });
                                                } else {
                                                    rows.push([
                                                        category.title, item.name, (item.description || '').replace(/"/g, '""'),
                                                        'Default', '0', item.isVeg ? 'Yes' : 'No', item.popular ? 'Yes' : 'No',
                                                        item.mustTry ? 'Yes' : 'No', item.isNew ? 'Yes' : 'No',
                                                        String(item.gst_percent || 5), item.imageUrl || ''
                                                    ]);
                                                }
                                            });
                                        });

                                        const csvContent = [headers.join(','), ...rows.map(row => row.map(cell => `"${cell}"`).join(','))].join('\n');
                                        const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
                                        const url = URL.createObjectURL(blob);
                                        const link = document.createElement('a');
                                        link.href = url;
                                        link.download = `menu-export-${new Date().toISOString().split('T')[0]}.csv`;
                                        link.click();
                                        URL.revokeObjectURL(url);
                                    }}
                                    className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors"
                                >
                                    <Download className="h-4 w-4" />
                                    <span className="hidden sm:inline">Export</span>
                                </button>
                                <button onClick={() => setIsBulkUploadModalOpen(true)} className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors">
                                    <Upload className="h-4 w-4" />
                                    <span className="hidden sm:inline">Bulk Upload</span>
                                </button>
                                <button onClick={handleAddNewCategory} className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors">
                                    <PlusCircle className="h-4 w-4" />
                                    <span className="hidden sm:inline">Add Category</span>
                                </button>
                                <button onClick={confirmSaveChanges} className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-lg bg-gray-900 text-white hover:bg-gray-800 transition-colors shadow-sm">
                                    <Save className="h-4 w-4" />
                                    <span>Save All</span>
                                </button>
                            </div>
                        </div>

                        {/* Search Bar */}
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search menu items or categories..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all shadow-sm"
                            />
                        </div>
                    </div>

                    {/* Categories */}
                    <div className="space-y-4 pb-24">
                        {filteredMenuData.length > 0 ? (
                            filteredMenuData.map(category => (
                                <div key={category.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
                                    {/* Category Header */}
                                    <div className="px-5 py-4 flex justify-between items-center border-b border-gray-100 bg-gray-50/50">
                                        <input
                                            type="text"
                                            value={category.title}
                                            onChange={(e) => handleCategoryTitleChange(category.id, e.target.value)}
                                            className="text-lg font-bold border-none focus:ring-0 outline-none bg-transparent text-gray-900 placeholder-gray-400 flex-1"
                                            placeholder="Category Name"
                                        />
                                        <div className="flex items-center gap-1">
                                            <button onClick={() => confirmRemoveCategory(category.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                            <button onClick={() => handleCategoryToggle(category.id)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                                                {openCategories[category.id] ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Category Items */}
                                    {openCategories[category.id] && (
                                        <div className="p-4">
                                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                                {category.items.map((item, _) => {
                                                    // Find the original index of this item in the unfiltered menuData
                                                    // This is crucial because 'category.items' here is a filtered list, so its indices
                                                    // do not match the main state indices used by update handlers.
                                                    const originalCategory = menuData.find(c => c.id === category.id);
                                                    const itemIndex = originalCategory?.items.indexOf(item) ?? -1;

                                                    if (itemIndex === -1) return null;

                                                    return (
                                                        <div key={itemIndex} className="bg-gray-50 rounded-xl p-4 border border-gray-100 hover:border-gray-200 transition-all group">
                                                            <div className="flex gap-4">
                                                                {/* Image */}
                                                                <div className="flex-shrink-0">
                                                                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-lg overflow-hidden bg-gray-200 group/image">
                                                                        <Image
                                                                            src={item.imageUrl}
                                                                            alt={item.name}
                                                                            width={96}
                                                                            height={96}
                                                                            className="w-full h-full object-cover"
                                                                            onError={(e) => { (e.target as HTMLImageElement).src = 'https://placehold.co/100x100/e2e8f0/94a3b8?text=+' }}
                                                                        />
                                                                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/image:opacity-100 transition-opacity flex items-center justify-center gap-1">
                                                                            <label htmlFor={`image-upload-${category.id}-${itemIndex}`} className="p-1.5 bg-white/20 backdrop-blur-sm rounded-lg text-white hover:bg-white/40 cursor-pointer transition-colors" title="Upload image">
                                                                                {uploadingItems[`${category.id}-${itemIndex}`] ? (
                                                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                                                ) : (
                                                                                    <Upload className="h-3.5 w-3.5" />
                                                                                )}
                                                                            </label>
                                                                            <button onClick={() => openImageUrlModal(category.id, itemIndex)} className="p-1.5 bg-white/20 backdrop-blur-sm rounded-lg text-white hover:bg-white/40 transition-colors" title="Image URL">
                                                                                <LinkIcon className="h-3.5 w-3.5" />
                                                                            </button>
                                                                            <button
                                                                                onClick={() => handleItemChange(category.id, itemIndex, 'imageUrl', '')}
                                                                                className="p-1.5 bg-red-500/70 backdrop-blur-sm rounded-lg text-white hover:bg-red-600 transition-colors"
                                                                                title="Remove image"
                                                                            >
                                                                                <Trash2 className="h-3.5 w-3.5" />
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                    <input
                                                                        id={`image-upload-${category.id}-${itemIndex}`}
                                                                        type="file"
                                                                        accept="image/*"
                                                                        className="hidden"
                                                                        onChange={(e) => handleImageUpload(e, category.id, itemIndex)}
                                                                    />
                                                                </div>

                                                                {/* Content */}
                                                                <div className="flex-1 min-w-0">
                                                                    {/* Name + Delete */}
                                                                    <div className="flex items-start justify-between gap-2 mb-2">
                                                                        <input
                                                                            type="text"
                                                                            value={item.name}
                                                                            onChange={(e) => handleItemChange(category.id, itemIndex, 'name', e.target.value)}
                                                                            className="flex-1 font-semibold text-gray-900 bg-transparent border-none p-0 focus:ring-0 text-base placeholder-gray-400"
                                                                            placeholder="Item Name"
                                                                        />
                                                                        <button
                                                                            onClick={() => removeItem(category.id, itemIndex)}
                                                                            className="p-1 text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                                                                        >
                                                                            <Trash2 className="h-4 w-4" />
                                                                        </button>
                                                                    </div>

                                                                    {/* Description */}
                                                                    <textarea
                                                                        value={item.description}
                                                                        onChange={(e) => handleItemChange(category.id, itemIndex, 'description', e.target.value)}
                                                                        className="w-full text-sm text-gray-500 bg-white border border-gray-200 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-gray-900 resize-none h-16 placeholder-gray-300"
                                                                        placeholder="Description..."
                                                                    />

                                                                    {/* Prices */}
                                                                    <div className="flex flex-wrap items-center gap-2 mt-3">
                                                                        {(item.prices || []).map((price, priceIndex) => (
                                                                            <div key={priceIndex} className="flex items-center bg-white rounded-lg px-2.5 py-1.5 border border-gray-200 text-sm">
                                                                                <input
                                                                                    type="text"
                                                                                    placeholder="Size"
                                                                                    value={price.label}
                                                                                    onChange={(e) => handlePriceChange(category.id, itemIndex, priceIndex, 'label', e.target.value)}
                                                                                    className="w-14 bg-transparent border-none p-0 focus:ring-0 text-gray-600 placeholder-gray-300 text-sm"
                                                                                />
                                                                                <span className="text-gray-300 mx-1">|</span>
                                                                                <span className="text-gray-400">₹</span>
                                                                                <input
                                                                                    type="number"
                                                                                    placeholder="0"
                                                                                    value={price.price}
                                                                                    onChange={(e) => handlePriceChange(category.id, itemIndex, priceIndex, 'price', e.target.value)}
                                                                                    onBlur={() => handlePriceBlur(category.id, itemIndex, priceIndex, 'price')}
                                                                                    className="w-12 bg-transparent border-none p-0 focus:ring-0 text-gray-900 font-semibold text-sm"
                                                                                />
                                                                                {(item.prices?.length || 0) > 1 && (
                                                                                    <button onClick={() => removePriceOption(category.id, itemIndex, priceIndex)} className="ml-1 text-gray-300 hover:text-red-500">
                                                                                        <X className="h-3 w-3" />
                                                                                    </button>
                                                                                )}
                                                                            </div>
                                                                        ))}
                                                                        <button onClick={() => addPriceOption(category.id, itemIndex)} className="text-xs font-medium text-gray-500 hover:text-gray-700 flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-white border border-dashed border-gray-300 transition-colors">
                                                                            <Plus className="h-3 w-3" /> Price
                                                                        </button>
                                                                    </div>

                                                                    {/* Tags & GST */}
                                                                    <div className="flex flex-wrap items-center gap-3 mt-3 pt-3 border-t border-gray-100">
                                                                        <label className="flex items-center gap-1.5 cursor-pointer">
                                                                            <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${item.isVeg ? 'bg-green-500 border-green-500' : 'border-gray-300'}`}>
                                                                                {item.isVeg && <span className="text-white text-[10px]">✓</span>}
                                                                            </div>
                                                                            <input type="checkbox" checked={item.isVeg} onChange={(e) => handleItemChange(category.id, itemIndex, 'isVeg', e.target.checked)} className="hidden" />
                                                                            <span className="text-xs font-medium text-gray-600">Veg</span>
                                                                        </label>
                                                                        <label className="flex items-center gap-1.5 cursor-pointer">
                                                                            <input type="checkbox" checked={item.popular} onChange={(e) => handleItemChange(category.id, itemIndex, 'popular', e.target.checked)} className="w-3.5 h-3.5 rounded border-gray-300 text-orange-500 focus:ring-orange-500" />
                                                                            <span className="text-xs font-medium text-gray-600">Popular</span>
                                                                        </label>
                                                                        <label className="flex items-center gap-1.5 cursor-pointer">
                                                                            <input type="checkbox" checked={item.mustTry} onChange={(e) => handleItemChange(category.id, itemIndex, 'mustTry', e.target.checked)} className="w-3.5 h-3.5 rounded border-gray-300 text-amber-500 focus:ring-amber-500" />
                                                                            <span className="text-xs font-medium text-gray-600">Must Try</span>
                                                                        </label>
                                                                        <label className="flex items-center gap-1.5 cursor-pointer">
                                                                            <input type="checkbox" checked={item.isNew} onChange={(e) => handleItemChange(category.id, itemIndex, 'isNew', e.target.checked)} className="w-3.5 h-3.5 rounded border-gray-300 text-blue-500 focus:ring-blue-500" />
                                                                            <span className="text-xs font-medium text-gray-600">New</span>
                                                                        </label>
                                                                        <div className="flex items-center gap-1 ml-auto bg-white rounded-lg px-2 py-1 border border-gray-200">
                                                                            <input
                                                                                type="number"
                                                                                value={item.gst_percent ?? 5}
                                                                                onChange={(e) => handleItemChange(category.id, itemIndex, 'gst_percent', e.target.value === '' ? '' : parseFloat(e.target.value) || 0)}
                                                                                onBlur={() => handlePriceBlur(category.id, itemIndex, -1, 'gst_percent')}
                                                                                className="w-6 bg-transparent text-xs border-none p-0 focus:ring-0 text-right font-medium text-gray-700"
                                                                            />
                                                                            <span className="text-xs text-gray-400">% GST</span>
                                                                        </div>
                                                                    </div>

                                                                    {/* Customize Button */}
                                                                    <div className="mt-3 pt-3 border-t border-gray-100">
                                                                        <button
                                                                            onClick={() => openModifierModal(category.id, itemIndex)}
                                                                            className="flex items-center gap-2 text-xs font-medium text-purple-600 hover:text-purple-700 hover:bg-purple-50 px-3 py-1.5 rounded-lg transition-colors"
                                                                        >
                                                                            <Settings className="h-3.5 w-3.5" />
                                                                            Modifiers & Add-ons
                                                                            {((item.modifiers?.length || 0) + (item.addons?.length || 0)) > 0 && (
                                                                                <span className="bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full text-[10px] font-bold">
                                                                                    {(item.modifiers?.length || 0) + (item.addons?.length || 0)}
                                                                                </span>
                                                                            )}
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            {/* Add Item Button */}
                                            <button
                                                onClick={() => addNewItem(category.id)}
                                                className="w-full mt-4 py-3 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 hover:text-gray-600 hover:border-gray-300 hover:bg-white transition-all flex items-center justify-center gap-2"
                                            >
                                                <PlusCircle className="h-5 w-5" />
                                                <span className="font-medium text-sm">Add Item</span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))
                        ) : (
                            menuData.length > 0 ? (
                                <div className="text-center py-12">
                                    <p className="text-gray-500">No items found matching "{searchQuery}"</p>
                                </div>
                            ) : null
                        )}

                        {/* Empty State when no data at all (not search empty) */}
                        {menuData.length === 0 && !searchQuery && (
                            <div className="text-center py-16">
                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <BookOpen className="h-8 w-8 text-gray-400" />
                                </div>
                                <h3 className="text-lg font-semibold text-gray-800 mb-2">No Menu Categories</h3>
                                <p className="text-gray-500 max-w-sm mx-auto mb-6">Get started by creating your first category. You can add items to it afterwards.</p>
                                <button
                                    onClick={handleAddNewCategory}
                                    className="inline-flex items-center gap-2 px-6 py-3 bg-gray-900 text-white font-semibold rounded-xl hover:bg-gray-800 transition-colors shadow-lg shadow-gray-900/10"
                                >
                                    <PlusCircle className="h-5 w-5" />
                                    <span>Add First Category</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <ConfirmationModal
                isOpen={isConfirmationModalOpen}
                onClose={() => setIsConfirmationModalOpen(false)}
                {...confirmationModalProps}
            />
            <ImageUrlModal
                isOpen={isImageUrlModalOpen}
                onClose={() => setIsImageUrlModalOpen(false)}
                onSave={handleImageUrlSave}
            />
            <BulkMenuUploadModal
                isOpen={isBulkUploadModalOpen}
                onClose={() => setIsBulkUploadModalOpen(false)}
                onUpload={handleBulkData}
            />
            {modifierModalTarget && (
                <ModifierAddOnModal
                    isOpen={isModifierModalOpen}
                    onClose={() => setIsModifierModalOpen(false)}
                    itemName={menuData.find(c => c.id === modifierModalTarget.categoryId)?.items[modifierModalTarget.itemIndex]?.name || ''}
                    initialModifiers={menuData.find(c => c.id === modifierModalTarget.categoryId)?.items[modifierModalTarget.itemIndex]?.modifiers || []}
                    initialAddOns={menuData.find(c => c.id === modifierModalTarget.categoryId)?.items[modifierModalTarget.itemIndex]?.addons || []}
                    onSave={handleModifierSave}
                />
            )}

            {renderContent()}

            {user && ['team.celvix@gmail.com', 'viewnvibecafe@gmail.com'].includes(user.email || '') && (
                <a
                    href="tel:+917979057085"
                    className={`fixed bottom-8 right-8 z-30 bg-senoa-green text-white rounded-full pl-5 pr-6 py-3.5 shadow-2xl hover:bg-senoa-green-dark hover:scale-105 flex items-center gap-3 group border border-white/10 backdrop-blur-md transition-all duration-300 transform ${isFloatingButtonVisible ? 'translate-y-0 opacity-100' : 'translate-y-24 opacity-0 pointer-events-none'}`}
                >
                    <div className="relative flex items-center justify-center bg-white/10 p-2 rounded-full">
                        <Phone className="h-4 w-4 animate-pulse text-senoa-accent" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-[10px] text-senoa-accent uppercase tracking-wider font-bold leading-none mb-0.5">Support</span>
                        <span className="text-sm font-semibold hidden sm:inline leading-none">Call Us</span>
                    </div>
                </a>
            )}
        </div>
    );
};

export default EditMenuPage;
