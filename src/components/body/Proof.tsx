import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { ACHIEVEMENTS } from '@/data/achievements';
import { EDUCATION } from '@/data/education';
import { FEATURED_STATS, MORE_STATS } from '@/data/highlights';
import { PROJECTS } from '@/data/projects';
import { QUANT_SIGNALS, QUANT_SUMMARY } from '@/data/quant';
import { RESEARCH_PROJECT_IDS, RESEARCH_SUMMARY } from '@/data/research';
import { SKILLS } from '@/data/skills';

import { INK } from './ink';

const LABEL = 'font-mono text-[11.5px] uppercase tracking-[0.14em]';
const ACTION = 'inline-flex items-center gap-1 text-[12.5px] font-semibold';

const RESEARCH = RESEARCH_PROJECT_IDS.flatMap((id) => PROJECTS.filter((project) => project.id === id));

/** The numbers, the results behind them, and the work a quant or a research reader would look for. */
export function Proof() {
  return (
    <>
      <ul className="grid border-l border-t md:grid-cols-3" style={{ borderColor: INK.line }}>
        {FEATURED_STATS.map((stat) => (
          <li key={stat.id} className="border-b border-r px-5 py-6 md:px-6 md:py-7" style={{ borderColor: INK.line }}>
            <p className="text-[clamp(32px,3.6vw,52px)] font-semibold leading-none tracking-[-0.04em] tabular-nums" style={{ color: INK.bright }}>
              {stat.display}
            </p>
            <p className="mt-3 text-[14px] leading-[1.5]" style={{ color: INK.dim }}>
              {stat.label}
            </p>
          </li>
        ))}
      </ul>
      {MORE_STATS.length > 0 ? (
        <ul className="mt-5 grid gap-x-10 gap-y-2.5 md:grid-cols-2">
          {MORE_STATS.map((stat) => (
            <li key={stat.id} className="flex items-baseline gap-3 text-[14px] leading-[1.45]" style={{ color: INK.dim }}>
              <span className="w-[86px] shrink-0 text-[15px] font-semibold tabular-nums" style={{ color: INK.body }}>
                {stat.display}
              </span>
              {stat.label}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-14 grid gap-x-12 gap-y-12 md:grid-cols-2">
        <div>
          <h3 className={LABEL} style={{ color: INK.dim }}>
            Recognition
          </h3>
          <ul className="mt-5 flex flex-col gap-6">
            {ACHIEVEMENTS.map((entry) => (
              <li key={entry.id}>
                <p className="text-[15.5px] font-semibold" style={{ color: INK.bright }}>
                  {entry.label}
                </p>
                <p className="mt-1 text-[14px] leading-[1.6]" style={{ color: INK.dim }}>
                  {entry.detail}
                </p>
                {entry.proofImage ? (
                  <figure className="mt-3 w-full max-w-[320px] overflow-hidden rounded-lg border" style={{ borderColor: INK.line }}>
                    <Image
                      src={entry.proofImage.src}
                      alt={entry.proofImage.alt}
                      width={442}
                      height={154}
                      sizes="320px"
                      className="h-auto w-full"
                    />
                    {entry.proofImage.caption ? (
                      <figcaption className="px-3 py-1.5 text-[11px] leading-[1.5]" style={{ color: INK.dim }}>
                        {entry.proofImage.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                ) : null}
                {entry.href ? (
                  <a href={entry.href} target="_blank" rel="noopener noreferrer" className={`mt-2.5 ${ACTION}`} style={{ color: '#c7d9ff' }}>
                    {entry.hrefLabel ?? 'View proof'}
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-12">
          <div id="quant" className="scroll-mt-6">
            <h3 className={LABEL} style={{ color: INK.dim }}>
              Quant / ML
            </h3>
            <p className="mt-5 text-[14px] leading-[1.65]" style={{ color: INK.body }}>
              {QUANT_SUMMARY}
            </p>
            <ul className="mt-5 border-t" style={{ borderColor: INK.line }}>
              {QUANT_SIGNALS.map((signal) => (
                <li key={signal.id} className="border-b py-4" style={{ borderColor: INK.line }}>
                  <p className="text-[14.5px] font-semibold" style={{ color: INK.bright }}>
                    {signal.title}
                  </p>
                  <p className="mt-1 text-[14px] leading-[1.6]" style={{ color: INK.dim }}>
                    {signal.detail}
                  </p>
                  {signal.projectId || signal.externalHref ? (
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                      {signal.projectId ? (
                        <Link href={`/projects/${signal.projectId}`} className={ACTION} style={{ color: '#c7d9ff' }}>
                          View project
                          <ArrowUpRight size={12} aria-hidden="true" />
                        </Link>
                      ) : null}
                      {signal.externalHref ? (
                        <a href={signal.externalHref} target="_blank" rel="noopener noreferrer" className={ACTION} style={{ color: '#c7d9ff' }}>
                          {signal.externalLabel ?? 'View proof'}
                          <ArrowUpRight size={12} aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>

          <div id="research" className="scroll-mt-6">
            <h3 className={LABEL} style={{ color: INK.dim }}>
              Research
            </h3>
            <p className="mt-5 text-[14px] leading-[1.65]" style={{ color: INK.body }}>
              {RESEARCH_SUMMARY}
            </p>
            <ul className="mt-5 border-t" style={{ borderColor: INK.line }}>
              {RESEARCH.map((project) => (
                <li key={project.id} className="border-b py-4" style={{ borderColor: INK.line }}>
                  <p className="text-[14.5px] font-semibold" style={{ color: INK.bright }}>
                    {project.name}
                  </p>
                  <p className="mt-1 font-mono text-[11.5px]" style={{ color: INK.dim }}>
                    {project.period}
                  </p>
                  <p className="mt-1.5 text-[14px] leading-[1.6]" style={{ color: INK.dim }}>
                    {/* The ten above already gave their result, so here they say what they are. */}
                    {project.featured ? project.summary : project.outcome}
                  </p>
                  <div className="mt-2">
                    <Link href={`/projects/${project.id}`} className={ACTION} style={{ color: '#c7d9ff' }}>
                      View project
                      <ArrowUpRight size={12} aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}

/** Education and the stack, as plain text: the stack is also tagged on each project. */
export function Background() {
  return (
    <div className="grid gap-x-12 gap-y-12 md:grid-cols-2">
      <div>
        <h3 className={LABEL} style={{ color: INK.dim }}>
          Education
        </h3>
        <ul className="mt-5 flex flex-col gap-7">
          {EDUCATION.map((entry) => (
            <li key={entry.id}>
              <p className="text-[17px] font-semibold leading-[1.25] tracking-[-0.01em]" style={{ color: INK.bright }}>
                {entry.institution}
              </p>
              <p className="mt-1 text-[14px]" style={{ color: INK.body }}>
                {entry.program}
              </p>
              <p className="mt-1 font-mono text-[12px]" style={{ color: INK.dim }}>
                {entry.period ? `${entry.period} · ` : ''}
                {entry.location}
              </p>
              {entry.coursework?.length ? (
                <p className="mt-2.5 text-[14px] leading-[1.65]" style={{ color: INK.dim }}>
                  {entry.coursework.join(' · ')}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
      <div id="skills" className="scroll-mt-6">
        <h3 className={LABEL} style={{ color: INK.dim }}>
          Stack
        </h3>
        <dl className="mt-5 flex flex-col gap-5">
          {SKILLS.map((group) => (
            <div key={group.category}>
              <dt className="text-[13.5px] font-semibold" style={{ color: INK.body }}>
                {group.category}
              </dt>
              <dd className="mt-1 text-[14px] leading-[1.65]" style={{ color: INK.dim }}>
                {group.items.join(' · ')}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
