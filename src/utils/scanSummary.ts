import type { CompetitorPageData } from '../lib/scraper';

/** Count the distinct pieces of intel a scan produced. */
export function countScanItems(data: CompetitorPageData): number {
    const text = (value?: string) => (value && value.trim() ? 1 : 0);
    return text(data.title) + text(data.description) + text(data.pricing) + text(data.h1)
        + data.h2s.length + data.features.length + data.techStack.length + data.ctaButtons.length
        + Object.values(data.socialLinks).filter(Boolean).length;
}

/** One of three user-facing outcomes: found N items, found nothing, or (elsewhere) failed. */
export function describeScan(data: CompetitorPageData): { found: number; message: string } {
    const found = countScanItems(data);
    return found === 0
        ? {
            found,
            message: 'Scan found nothing: the page returned no title, description, pricing, features, tech or social links. It may build its content with JavaScript or block automated visits. Enter details manually.',
        }
        : { found, message: `Scan found ${found} ${found === 1 ? 'item' : 'items'}.` };
}
