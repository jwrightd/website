'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

import { EXPERIENCE } from '@/data/experience';
import { PROJECTS } from '@/data/projects';

import { INK, ROLE_PROJECT, shortName } from './ink';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const EASE = [0.16, 1, 0.3, 1] as const;

/** Where a role starts on the axis: months since August 2025, read from "May 2026 – Present". */
function startOf(period: string): number {
  const [name, year] = period.split('–')[0].trim().split(/\s+/);
  const month = MONTHS.indexOf(name);
  if (month < 0 || !Number(year)) return 1;
  return Math.max(0, (Number(year) - 2025) * 12 + (month - 7));
}

/** A tick every four months from September 2025, with the year where it changes. */
function ticksFor(axis: number) {
  const out: { at: number; label: string }[] = [];
  for (let at = 1; at < axis - 2; at += 4) {
    const month = (7 + at) % 12;
    const year = 2025 + Math.floor((7 + at) / 12);
    out.push({ at, label: `${MONTHS[month].slice(0, 3)}${at === 1 || month === 0 ? ` ${year}` : ''}` });
  }
  return out;
}

/**
 * Experience as dated rows, each with its bar on one shared time axis, so the
 * fact that four of these roles ran side by side is seen rather than stated.
 * `axis` is the length of the axis in months, from August 2025 to now.
 */
export default function Roles({ axis }: { axis: number }) {
  const still = useReducedMotion();
  const columns = 'grid gap-x-8 gap-y-3 md:grid-cols-[minmax(0,270px)_minmax(0,1fr)]';
  return (
    <div>
      <div className={`${columns} max-md:hidden`} aria-hidden="true">
        <div />
        <div className="relative h-7 border-b" style={{ borderColor: INK.line }}>
          {ticksFor(axis).map((tick) => (
            <span
              key={tick.at}
              className="absolute top-0 border-l pl-2 font-mono text-[11px]"
              style={{ left: `${(tick.at / axis) * 100}%`, borderColor: INK.line, color: INK.faint, height: 28 }}
            >
              {tick.label}
            </span>
          ))}
          <span className="absolute right-0 top-0 font-mono text-[11px]" style={{ color: '#86b4ff' }}>
            now
          </span>
        </div>
      </div>
      <ul>
        {EXPERIENCE.map((role, i) => {
          const start = Math.min(startOf(role.period), axis - 2);
          const project = PROJECTS.find((entry) => entry.id === ROLE_PROJECT[role.pid]);
          return (
            <li key={role.pid} className={`${columns} border-b py-7`} style={{ borderColor: INK.line }}>
              <div>
                <h3 className="text-[22px] font-semibold leading-[1.12] tracking-[-0.02em]" style={{ color: INK.bright }}>
                  {role.organization}
                </h3>
                <p className="mt-1.5 text-[14px]" style={{ color: INK.body }}>
                  {role.role}
                </p>
                <p className="mt-1 font-mono text-[12px]" style={{ color: INK.dim }}>
                  {role.period}
                </p>
              </div>
              <div className="min-w-0">
                <div className="relative h-8">
                  <motion.div
                    className="role-bar absolute inset-y-0 right-0 origin-left rounded-md"
                    style={{ left: `${(start / axis) * 100}%`, background: i === 0 ? 'rgba(79,142,247,0.92)' : 'rgba(134,180,255,0.2)' }}
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, margin: '0px 0px -8% 0px' }}
                    transition={still ? { duration: 0 } : { duration: 0.8, delay: i * 0.07, ease: EASE }}
                  />
                  {role.scope ? (
                    <motion.span
                      className="role-bar absolute inset-y-0 flex items-center whitespace-nowrap pl-3 font-mono text-[11.5px]"
                      style={{ left: `${(start / axis) * 100}%`, color: i === 0 ? '#08101f' : '#dbe7ff' }}
                      initial={{ opacity: 0 }}
                      whileInView={{ opacity: 1 }}
                      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
                      transition={still ? { duration: 0 } : { duration: 0.3, delay: 0.35 + i * 0.07 }}
                    >
                      {role.scope}
                    </motion.span>
                  ) : null}
                </div>
                <p className="mt-4 max-w-[680px] text-[14.5px] leading-[1.65]" style={{ color: INK.body }}>
                  {role.focus}
                </p>
                {role.highlights?.length ? (
                  <ul className="mt-3 flex flex-col gap-1.5">
                    {role.highlights.map((item) => (
                      <li key={item} className="flex gap-3 text-[13.5px] leading-[1.55]" style={{ color: INK.dim }}>
                        <span className="mt-[9px] h-px w-3 shrink-0" style={{ background: '#86b4ff' }} aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {project ? (
                  <Link href={`/projects/${project.id}`} className="mt-3.5 inline-flex items-center gap-1 text-[13px] font-medium" style={{ color: '#c7d9ff' }}>
                    The project: {shortName(project)} <ArrowUpRight size={13} aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
