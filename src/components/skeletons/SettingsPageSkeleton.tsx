'use client';

export const SettingsPageSkeleton = () => {
    return (
        <div className="min-h-screen bg-gray-50 pb-20 animate-pulse">
            {/* Header */}
            <div className="bg-white border-b sticky top-0 z-20">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center gap-2">
                            <div className="h-5 w-5 bg-gray-200 rounded"></div>
                            <div className="h-5 w-48 bg-gray-200 rounded"></div>
                        </div>
                        <div className="h-10 w-36 bg-gray-200 rounded-lg"></div>
                    </div>
                </div>
            </div>

            <main className="container mx-auto p-4 sm:p-6 lg:p-8 max-w-5xl space-y-6">
                {[1, 2, 3, 4, 5].map((section) => (
                    <section key={section} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                        {/* Section Header */}
                        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                            <div className="h-5 w-5 bg-gray-200 rounded"></div>
                            <div className="h-5 w-40 bg-gray-200 rounded"></div>
                        </div>

                        {/* Section Content */}
                        <div className="p-6">
                            {section <= 3 ? (
                                // Form fields (2-column grid)
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {[1, 2, 3, 4].map((field) => (
                                        <div key={field}>
                                            <div className="h-4 w-32 bg-gray-200 rounded mb-2"></div>
                                            <div className="h-10 w-full bg-gray-200 rounded-lg"></div>
                                        </div>
                                    ))}
                                </div>
                            ) : section === 4 ? (
                                // Social Media (2-column grid)
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {[1, 2, 3, 4].map((field) => (
                                        <div key={field}>
                                            <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
                                            <div className="h-10 w-full bg-gray-200 rounded-lg"></div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                // Working Hours
                                <div className="space-y-4">
                                    {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                                        <div key={day} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2 border-b border-gray-50 last:border-0">
                                            <div className="h-5 w-24 bg-gray-200 rounded"></div>
                                            <div className="flex items-center gap-4 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <div className="h-4 w-8 bg-gray-200 rounded"></div>
                                                    <div className="h-8 w-24 bg-gray-200 rounded"></div>
                                                </div>
                                                <div className="h-4 w-4 bg-gray-200 rounded"></div>
                                                <div className="flex items-center gap-2">
                                                    <div className="h-4 w-8 bg-gray-200 rounded"></div>
                                                    <div className="h-8 w-24 bg-gray-200 rounded"></div>
                                                </div>
                                            </div>
                                            <div className="h-5 w-20 bg-gray-200 rounded"></div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>
                ))}
            </main>
        </div>
    );
};
