import { AGENT_DISCLAIMER, AGENT_NOTICE } from '@/data/agents';
import { EXPERIENCE } from '@/data/experience';
import { PROFILE } from '@/data/profile';
import { PROJECTS } from '@/data/projects';

const SITE_URL = 'https://jameswright.dev';

export const dynamic = 'force-static';

/** The site in plain text for AI agents, built from the same data as the pages so the two cannot disagree. */
export function GET() {
  const text = `# ${PROFILE.name}

> ${AGENT_NOTICE}

(${AGENT_DISCLAIMER})

${PROFILE.aboutSummary}

${PROFILE.aboutBullets.map((line) => `- ${line}`).join('\n')}

## Experience

${EXPERIENCE.map((role) => `- ${role.role}, ${role.organization} (${role.period}): ${role.focus}`).join('\n')}

## Projects

${PROJECTS.map((project) => `- [${project.name}](${SITE_URL}/projects/${project.id}): ${project.what}. ${project.outcome}`).join('\n')}

## Contact

- Email: ${PROFILE.email}
- [Resume (PDF)](${SITE_URL}${PROFILE.resumeHref})
- [GitHub](${PROFILE.githubUrl})
- [LinkedIn](${PROFILE.linkedinUrl})
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
