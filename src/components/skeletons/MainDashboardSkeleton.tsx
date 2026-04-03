'use client';

export const MainDashboardSkeleton = () => {
    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 animate-pulse">
            {/* Header */}
            <div className="mb-6">
                <div className="h-8 w-48 bg-gray-200 rounded-lg mb-2"></div>
                <div className="h-4 w-64 bg-gray-200 rounded-lg"></div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 bg-gray-200 rounded-full"></div>
                            <div className="flex-1">
                                <div className="h-4 w-20 bg-gray-200 rounded mb-1"></div>
                                <div className="h-6 w-16 bg-gray-200 rounded"></div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Active Orders Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                    <div className="h-6 w-32 bg-gray-200 rounded"></div>
                    <div className="h-8 w-28 bg-gray-200 rounded-lg"></div>
                </div>

                <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
                            <div className="flex justify-between items-start mb-3">
                                <div className="h-5 w-24 bg-gray-200 rounded"></div>
                                <div className="h-6 w-20 bg-gray-200 rounded-full"></div>
                            </div>
                            <div className="space-y-2 mb-3">
                                <div className="h-4 w-32 bg-gray-200 rounded"></div>
                                <div className="h-4 w-full bg-gray-200 rounded"></div>
                            </div>
                            <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                                <div className="h-5 w-20 bg-gray-200 rounded"></div>
                                <div className="flex gap-2">
                                    <div className="h-8 w-8 bg-gray-200 rounded-full"></div>
                                    <div className="h-8 w-8 bg-gray-200 rounded-full"></div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Today's Reservations & Reviews */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Reservations */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                        <div className="h-6 w-40 bg-gray-200 rounded"></div>
                    </div>
                    <div className="p-4 space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="bg-gray-50 p-3 rounded-lg">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="h-4 w-32 bg-gray-200 rounded"></div>
                                    <div className="h-5 w-16 bg-gray-200 rounded-full"></div>
                                </div>
                                <div className="flex gap-4 text-sm">
                                    <div className="h-3 w-20 bg-gray-200 rounded"></div>
                                    <div className="h-3 w-24 bg-gray-200 rounded"></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Reviews */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                        <div className="h-6 w-36 bg-gray-200 rounded"></div>
                    </div>
                    <div className="p-4 space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="bg-gray-50 p-3 rounded-lg">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex gap-1">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <div key={star} className="h-4 w-4 bg-gray-200 rounded"></div>
                                        ))}
                                    </div>
                                    <div className="h-4 w-20 bg-gray-200 rounded"></div>
                                </div>
                                <div className="h-3 w-32 bg-gray-200 rounded mb-1"></div>
                                <div className="h-3 w-full bg-gray-200 rounded"></div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};
