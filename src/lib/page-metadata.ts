import type { Metadata } from 'next';

interface PageMetadataOptions {
  /** The page's own title; the layout adds the name after it. */
  title: string;
  description: string;
  /** The page's own address, from the site root. It is the one search engines are told to index. */
  path: string;
  /** What a shared link says, where that should differ from the search description. */
  shareDescription?: string;
  /** Leave out where the route draws its own opengraph-image. */
  image?: string;
}

/**
 * Metadata for every page but the home page. Next merges metadata shallowly, so a page that
 * leaves out its address or its share card keeps the parent's, and is then described to search
 * engines and link previews as the home page.
 */
export function pageMetadata({ title, description, path, shareDescription = description, image }: PageMetadataOptions): Metadata {
  const shareTitle = `${title} — James Wright`;
  const images = image ? { images: [{ url: image, width: 1200, height: 630, alt: shareTitle }] } : {};
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', url: path, siteName: 'James Wright', locale: 'en_US', title: shareTitle, description: shareDescription, ...images },
    twitter: { card: 'summary_large_image', title: shareTitle, description: shareDescription, ...images },
  };
}
