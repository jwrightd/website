import type { MetadataRoute } from 'next';
import { PROJECTS } from '@/data/projects';

const SITE_URL = 'https://jameswright.dev';
/** When the content last changed in a way worth a new crawl. */
const UPDATED = new Date('2026-12-22');

export default function sitemap(): MetadataRoute.Sitemap {
  const projectEntries = PROJECTS.map((project) => ({
    url: `${SITE_URL}/projects/${project.id}`,
    lastModified: UPDATED,
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }));

  return [
    {
      url: SITE_URL,
      lastModified: UPDATED,
      changeFrequency: 'monthly',
      priority: 1,
    },
    {
      url: `${SITE_URL}/projects`,
      lastModified: UPDATED,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    ...projectEntries,
    {
      url: `${SITE_URL}/story`,
      lastModified: UPDATED,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
  ];
}
