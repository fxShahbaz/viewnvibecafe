'use client';

export const CouponsSkeleton = () => {
    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 animate-pulse">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div>
                    <div className="h-8 w-40 bg-gray-200 rounded-lg mb-2"></div>
                    <div className="h-4 w-56 bg-gray-200 rounded-lg"></div>
                </div>
                <div className="h-10 w-36 bg-gray-200 rounded-lg"></div>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 border-b border-gray-200 pb-2">
                <div className="h-10 w-24 bg-gray-200 rounded-t-lg"></div>
                <div className="h-10 w-24 bg-gray-200 rounded-t-lg"></div>
            </div>

            {/* Coupons Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                        <div className="space-y-4">
                            {/* Code and Actions */}
                            <div className="flex justify-between items-start">
                                <div className="space-y-2">
                                    <div className="h-6 w-32 bg-gray-200 rounded"></div>
                                    <div className="h-4 w-48 bg-gray-200 rounded"></div>
                                </div>
                                <div className="flex gap-2">
                                    <div className="h-8 w-8 bg-gray-200 rounded"></div>
                                    <div className="h-8 w-8 bg-gray-200 rounded"></div>
                                </div>
                            </div>

                            {/* Discount Info */}
                            <div className="flex items-center gap-4 pt-3 border-t border-gray-100">
                                <div className="flex items-center gap-2">
                                    <div className="h-5 w-5 bg-gray-200 rounded"></div>
                                    <div className="h-4 w-20 bg-gray-200 rounded"></div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="h-5 w-5 bg-gray-200 rounded"></div>
                                    <div className="h-4 w-24 bg-gray-200 rounded"></div>
                                </div>
                            </div>

                            {/* Validity and Usage */}
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2">
                                    <div className="h-5 w-5 bg-gray-200 rounded"></div>
                                    <div className="h-4 w-28 bg-gray-200 rounded"></div>
                                </div>
                                <div className="h-4 w-16 bg-gray-200 rounded"></div>
                            </div>

                            {/* Toggle Active */}
                            <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                                <div className="h-4 w-20 bg-gray-200 rounded"></div>
                                <div className="h-6 w-12 bg-gray-200 rounded-full"></div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
