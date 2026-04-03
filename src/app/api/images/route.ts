
import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';

export const dynamic = 'force-dynamic'; // Ensure it runs request-time logic if needed, though caching headers are set.

const FALLBACK_SVG = (width: number) => `
<svg width="${width}" height="${width}" viewBox="0 0 ${width} ${width}" xmlns="http://www.w3.org/2000/svg" style="background:#f0f0f0">
  <rect width="100%" height="100%" fill="#f0f0f0"/>
  <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" fill="#999" font-size="14">Image n/a</text>
</svg>
`;

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const urlParam = searchParams.get('url');
    const widthParam = searchParams.get('w');
    const qualityParam = searchParams.get('q');

    if (!urlParam || !widthParam) {
        return new NextResponse('Missing parameters', { status: 400 });
    }

    const width = parseInt(widthParam, 10) || 640;
    const quality = parseInt(qualityParam || '75', 10);
    const acceptHeader = req.headers.get('accept') || '';
    const isWebPSupported = acceptHeader.includes('image/webp');

    // Prepare cache headers
    const cacheHeaders = {
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Vary': 'Accept', // Important since we serve different formats
    };

    let imageBuffer: Buffer | null = null;
    let contentType: string | null = null;

    try {
        // ---------------------------------------------------------
        // 1. Source Fetching
        // ---------------------------------------------------------

        // Check if local image (assumes starts with /)
        const isLocal = urlParam.startsWith('/');

        if (isLocal) {
            try {
                // Strategy A: Direct Filesystem Read (Fastest)
                const filePath = path.join(process.cwd(), 'public', urlParam);
                imageBuffer = await fs.readFile(filePath);
            } catch (err: any) {
                // Fallback: Fetch loopback (for serverless where fs might differ or if file missing)
                // If file missing (ENOENT), we might catch it here or in fetch
                if (err.code === 'ENOENT') {
                    // File truly missing -> 404 Logic
                    throw new Error('NotFound');
                }

                // Try fetching via HTTP as fallback
                try {
                    const origin = new URL(req.url).origin;
                    const res = await fetch(`${origin}${urlParam}`);
                    if (!res.ok) throw new Error('FetchFailed');
                    const arrayBuffer = await res.arrayBuffer();
                    imageBuffer = Buffer.from(arrayBuffer);
                } catch (fetchErr) {
                    throw new Error('NotFound');
                }
            }
        } else {
            // Remote Image
            try {
                // Strategy B: Browser Mimicry
                const res = await fetch(urlParam, {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                        'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8'
                    }
                });

                if (res.status === 404) throw new Error('NotFound');
                if (!res.ok) throw new Error('RemoteError'); // 403, 500 etc

                const arrayBuffer = await res.arrayBuffer();
                imageBuffer = Buffer.from(arrayBuffer);
            } catch (error: any) {
                if (error.message === 'NotFound') throw error;
                // For other remote errors (403 blocked, timeout), Redirect
                // This lets the client try to fetch directly
                return NextResponse.redirect(urlParam, { status: 307 });
            }
        }

        if (!imageBuffer) {
            throw new Error('NotFound');
        }

        // ---------------------------------------------------------
        // 2. Optimization Pipeline (Sharp)
        // ---------------------------------------------------------
        const pipeline = sharp(imageBuffer);

        // Resize
        pipeline.resize(width, null, {
            withoutEnlargement: true,
            fit: 'inside' // Maintain aspect ratio
        });

        // Format Logic
        if (isWebPSupported) {
            pipeline.webp({ quality, effort: 3 }); // Balance speed/size
            contentType = 'image/webp';
        } else {
            pipeline.jpeg({ quality, mozjpeg: true });
            contentType = 'image/jpeg';
        }

        const optimizedBuffer = await pipeline.toBuffer();

        return new NextResponse(optimizedBuffer as any, {
            status: 200,
            headers: {
                'Content-Type': contentType,
                ...cacheHeaders
            }
        });

    } catch (error: any) {
        console.error('Image Optimization Error:', error);

        // ---------------------------------------------------------
        // 3. Error Resilience (Fallbacks)
        // ---------------------------------------------------------

        if (error.message === 'NotFound' || error.code === 'ENOENT') {
            // Return SVG Placeholder (200 OK so UI doesn't break)
            const svg = FALLBACK_SVG(width);
            return new NextResponse(svg, {
                status: 200,
                headers: {
                    'Content-Type': 'image/svg+xml',
                    'Cache-Control': 'public, max-age=3600' // Cache shorter for missing
                }
            });
        }

        // Default: Redirect to original if anything else fails
        return NextResponse.redirect(urlParam, { status: 307 });
    }
}
