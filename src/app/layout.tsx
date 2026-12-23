import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/react';
import { AGENT_COMMENT } from '@/data/agents';
import { PROFILE } from '@/data/profile';
import { POSITIONING } from '@/data/highlights';
import './globals.css';

const SITE_URL = 'https://jameswright.dev';
const DESCRIPTION =
  'James Wright — Duke Math + CS, software and machine learning. An adaptive honeypot for STINGAR, the Apex chess engine, and a co-developed open-source package behind a bioRxiv preprint.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'James Wright — Duke Math + CS · Software & ML',
    template: '%s — James Wright',
  },
  description: DESCRIPTION,
  applicationName: 'James Wright',
  authors: [{ name: 'James Wright', url: SITE_URL }],
  creator: 'James Wright',
  keywords: [
    'James Wright',
    'Duke University',
    'software engineer',
    'machine learning',
    'quantitative',
    'portfolio',
  ],
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: 'James Wright',
    title: 'James Wright — Duke Math + CS · Software & ML',
    description: DESCRIPTION,
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'James Wright — Duke Math + CS · Software & ML',
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  category: 'technology',
};

export const viewport: Viewport = {
  themeColor: '#0f0f11',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

// Marks the page as scripted before first paint, so the no-JavaScript fallbacks in
// globals.css apply only when scripts are off.
const SCRIPTED_BOOTSTRAP = `document.documentElement.classList.add('js');`;

const personJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: PROFILE.name,
  url: SITE_URL,
  jobTitle: 'Software Engineer Intern',
  worksFor: { '@type': 'Organization', name: 'Forewarned' },
  description: POSITIONING,
  email: `mailto:${PROFILE.email}`,
  address: { '@type': 'PostalAddress', addressLocality: 'Durham', addressRegion: 'NC', addressCountry: 'US' },
  // A current student, so Duke is an affiliation; no dates either way.
  affiliation: { '@type': 'CollegeOrUniversity', name: 'Duke University' },
  alumniOf: { '@type': 'EducationalOrganization', name: 'Thomas Jefferson High School for Science and Technology' },
  sameAs: [PROFILE.githubUrl, PROFILE.linkedinUrl],
  knowsAbout: [
    'Machine Learning',
    'Software Engineering',
    'Mathematics',
    'Neural Differential Equations',
    'Spatial Omics',
    'Computer Vision',
    'Quantitative Finance',
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="font-sans antialiased bg-[#080b14]">
        {/* React cannot render an HTML comment by itself, hence the empty wrapper. */}
        <div hidden dangerouslySetInnerHTML={{ __html: AGENT_COMMENT }} />
        <script dangerouslySetInnerHTML={{ __html: SCRIPTED_BOOTSTRAP }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
