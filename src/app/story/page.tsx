import StoryWorld from '@/components/StoryWorld';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata = pageMetadata({
  title: 'Your Move',
  path: '/story',
  description:
    'A scroll-played chess film: the work of James Wright — Duke Math + CS, USCF Candidate Master, software and ML — told as one continuous game.',
  image: '/opengraph-image',
});

export default function StoryPage() {
  return <StoryWorld />;
}
