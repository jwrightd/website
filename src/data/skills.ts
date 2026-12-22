import type { Skill } from '@/types';

/** The resume's Technical Skills section, group for group. */
export const SKILLS: Skill[] = [
  {
    category: 'Languages',
    items: ['Python', 'C++', 'C', 'Java', 'TypeScript', 'JavaScript', 'SQL', 'Bash', 'HTML', 'CSS', 'some Rust'],
  },
  {
    category: 'Machine learning & data',
    items: [
      'PyTorch',
      'JAX',
      'Diffrax',
      'Equinox',
      'scikit-learn',
      'XGBoost',
      'Hugging Face',
      'NumPy',
      'SciPy',
      'pandas',
      'OpenCV',
      'YOLOv11',
      'AnnData',
      'Weights & Biases',
    ],
  },
  {
    category: 'Backend & web',
    items: ['FastAPI', 'Pydantic', 'WebSockets', 'asyncio', 'React', 'Next.js', 'LangGraph', 'Firebase', 'Stripe', 'Auth0'],
  },
  {
    category: 'Systems & cloud',
    items: ['Linux', 'Docker', 'Terraform', 'GCP', 'AWS (S3, EC2)', 'PostgreSQL', 'SQLite', 'eBPF', 'CMake', 'Git', 'pytest'],
  },
  {
    category: 'AI tools',
    items: ['Claude, Gemini and OpenAI APIs', 'Whisper', 'ElevenLabs', 'Claude Code', 'Codex'],
  },
];
