'use client';

export const MessagesSkeleton = () => {
    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-pulse">
            <div className="flex justify-between items-center">
                <div>
                    <div className="h-8 w-48 bg-gray-200 rounded-lg mb-2"></div>
                    <div className="h-4 w-64 bg-gray-200 rounded-lg"></div>
                </div>
                <div className="h-10 w-24 bg-gray-200 rounded-lg"></div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                <div className="divide-y">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="p-6">
                            <div className="flex justify-between items-start gap-4">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="h-5 w-32 bg-gray-200 rounded"></div>
                                        <div className="h-4 w-40 bg-gray-200 rounded"></div>
                                    </div>
                                    <div className="space-y-2 mt-2">
                                        <div className="h-4 w-3/4 bg-gray-200 rounded"></div>
                                        <div className="h-4 w-1/2 bg-gray-200 rounded"></div>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-2">
                                    <div className="h-8 w-24 bg-gray-200 rounded"></div>
                                    <div className="h-8 w-8 bg-gray-200 rounded"></div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
