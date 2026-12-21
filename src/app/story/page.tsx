import type { Metadata } from 'next';
import StoryWorld from '@/components/StoryWorld';

export const metadata: Metadata = {
  title: 'Your Move',
  description:
    'A scroll-played chess film: the career of James Wright — Duke Math + CS, USCF Candidate Master, software & ML engineer — told as one continuous game.',
};

export default function StoryPage() {
  return <StoryWorld />;
}
