'use client';

export const ReservationsSkeleton = () => {
    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 animate-pulse">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div>
                    <div className="h-8 w-48 bg-gray-200 rounded-lg mb-2"></div>
                    <div className="h-4 w-64 bg-gray-200 rounded-lg"></div>
                </div>
                <div className="h-10 w-40 bg-gray-200 rounded-lg"></div>
            </div>

            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 h-10 bg-gray-200 rounded-lg"></div>
                <div className="flex gap-2">
                    <div className="h-10 w-24 bg-gray-200 rounded-lg"></div>
                    <div className="h-10 w-24 bg-gray-200 rounded-lg"></div>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-2">
                {['All', 'Today', 'Tomorrow', 'Upcoming', 'Past'].map((_, i) => (
                    <div key={i} className="h-9 w-24 bg-gray-200 rounded-lg flex-shrink-0"></div>
                ))}
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <div className="h-4 w-20 bg-gray-200 rounded mb-2"></div>
                        <div className="h-8 w-12 bg-gray-200 rounded"></div>
                    </div>
                ))}
            </div>

            {/* Reservations Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        {/* Date Badge */}
                        <div className="bg-gray-50 px-4 py-2 border-b border-gray-100">
                            <div className="h-4 w-32 bg-gray-200 rounded"></div>
                        </div>

                        {/* Content */}
                        <div className="p-4 space-y-3">
                            {/* Customer Name */}
                            <div className="flex items-center gap-2">
                                <div className="h-5 w-5 bg-gray-200 rounded"></div>
                                <div className="h-4 w-32 bg-gray-200 rounded"></div>
                            </div>

                            {/* Phone */}
                            <div className="flex items-center gap-2">
                                <div className="h-5 w-5 bg-gray-200 rounded"></div>
                                <div className="h-4 w-28 bg-gray-200 rounded"></div>
                            </div>

                            {/* Time and Guests */}
                            <div className="flex gap-4">
                                <div className="flex items-center gap-2">
                                    <div className="h-5 w-5 bg-gray-200 rounded"></div>
                                    <div className="h-4 w-16 bg-gray-200 rounded"></div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="h-5 w-5 bg-gray-200 rounded"></div>
                                    <div className="h-4 w-12 bg-gray-200 rounded"></div>
                                </div>
                            </div>

                            {/* Status Badge */}
                            <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                                <div className="h-6 w-20 bg-gray-200 rounded-full"></div>
                                <div className="h-8 w-8 bg-gray-200 rounded"></div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
