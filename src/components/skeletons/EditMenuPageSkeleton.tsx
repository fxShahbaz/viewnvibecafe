'use client';

import { Menu, LogOut, PlusCircle, Save } from 'lucide-react';

const SkeletonItem = () => (
    <div className="p-4 border rounded-xl flex space-x-4 items-start bg-gray-50/50 h-full">
        <div className="w-20 h-20 sm:w-24 sm:h-24 bg-gray-200 rounded-lg flex-shrink-0"></div>
        <div className="flex-grow space-y-3 min-w-0">
            <div className="flex justify-between items-start gap-2">
                <div className="h-5 bg-gray-200 rounded w-1/2"></div>
                <div className="h-5 w-5 bg-gray-200 rounded-md"></div>
            </div>
            <div className="h-14 bg-gray-200 rounded w-full"></div>
            <div className="flex gap-2">
                <div className="h-6 bg-gray-200 rounded w-16"></div>
                <div className="h-6 bg-gray-200 rounded w-16"></div>
            </div>
            <div className="h-4 bg-gray-200 rounded w-full mt-2"></div>
        </div>
    </div>
);

const SkeletonCategory = () => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 flex justify-between items-center bg-white border-b border-gray-100">
            <div className="h-7 bg-gray-200 rounded-lg w-1/3"></div>
            <div className="flex items-center space-x-2">
                <div className="h-8 w-8 bg-gray-200 rounded-lg"></div>
                <div className="h-8 w-8 bg-gray-200 rounded-lg"></div>
            </div>
        </div>
        <div className="p-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <SkeletonItem />
                <SkeletonItem />
                <SkeletonItem />
                <SkeletonItem />
            </div>
            <div className="mt-4 h-12 border-2 border-dashed border-gray-200 rounded-xl"></div>
        </div>
    </div>
);


export const EditMenuPageSkeleton = () => {
    return (
        <div className="min-h-screen bg-gray-50 animate-pulse">
            <header className="bg-white border-b sticky top-0 z-20">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center space-x-2">
                            <div className="p-2 rounded-lg bg-gray-200 h-8 w-8"></div>
                            <div className="h-6 bg-gray-200 rounded w-32"></div>
                        </div>
                        <div className="flex items-center space-x-3">
                            <div className="h-9 bg-gray-200 rounded-lg w-28"></div>
                            <div className="h-9 bg-gray-200 rounded-lg w-28"></div>
                            <div className="h-9 bg-gray-900/10 rounded-lg w-24"></div>
                        </div>
                    </div>
                </div>
            </header>

            <main className="p-4 sm:p-6 lg:p-8">
                <div className="max-w-5xl mx-auto">
                    <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
                        <div className="h-8 bg-gray-200 rounded-lg w-48"></div>
                    </div>

                    <div className="space-y-6">
                        <SkeletonCategory />
                        <SkeletonCategory />
                    </div>
                </div>
            </main>
        </div>
    );
};
