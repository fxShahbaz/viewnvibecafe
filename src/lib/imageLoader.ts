'use client';

export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
    const params = new URLSearchParams();
    params.set('url', src);
    params.set('w', width.toString());
    if (quality) {
        params.set('q', quality.toString());
    }

    return `/api/images?${params.toString()}`;
}
