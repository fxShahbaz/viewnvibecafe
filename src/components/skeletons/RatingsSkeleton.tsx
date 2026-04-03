'use client';

export const RatingsSkeleton = () => {
    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-pulse">
            {/* Header Skeleton */}
            <div>
                <div className="h-8 w-48 bg-gray-200 rounded-lg mb-2"></div>
                <div className="h-4 w-64 bg-gray-200 rounded-lg"></div>
            </div>

            {/* Analytics Cards Skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Total & Average Card */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center items-center h-40">
                    <div className="h-4 w-24 bg-gray-200 rounded mb-4"></div>
                    <div className="h-10 w-32 bg-gray-200 rounded mb-4"></div>
                    <div className="h-3 w-20 bg-gray-200 rounded"></div>
                </div>

                {/* Star Breakdown Card */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 md:col-span-2 h-40">
                    <div className="h-5 w-32 bg-gray-200 rounded mb-4"></div>
                    <div className="space-y-3">
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className="flex items-center gap-3">
                                <div className="h-3 w-8 bg-gray-200 rounded"></div>
                                <div className="flex-1 h-2 bg-gray-200 rounded-full"></div>
                                <div className="h-3 w-6 bg-gray-200 rounded"></div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Feedback List Skeleton */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                    <div className="h-5 w-32 bg-gray-200 rounded"></div>
                </div>
                <div className="divide-y divide-gray-100">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="p-6">
                            <div className="flex justify-between items-start gap-4">
                                <div className="flex-1 space-y-3">
                                    <div className="flex gap-2">
                                        <div className="h-4 w-24 bg-gray-200 rounded"></div>
                                        <div className="h-4 w-16 bg-gray-200 rounded"></div>
                                    </div>
                                    <div className="h-4 w-3/4 bg-gray-200 rounded"></div>
                                    <div className="h-4 w-1/2 bg-gray-200 rounded"></div>
                                </div>
                                <div className="h-6 w-10 bg-gray-200 rounded"></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
