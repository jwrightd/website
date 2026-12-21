import type { Metadata } from 'next';

import ConceptLab from '@/components/lab/ConceptLab';

export const metadata: Metadata = {
  title: 'Concept lab',
  description: 'Working mockups of landing-page directions.',
  robots: { index: false, follow: false },
};

export default function LabPage() {
  return <ConceptLab />;
}
