import type { Metadata } from 'next';
import StaticSite from '@/components/StaticSite';

/** Set here rather than in the layout, where every other page would inherit it. */
export const metadata: Metadata = { alternates: { canonical: '/' } };

export default function Home() {
  return <StaticSite />;
}
