'use client';

import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowUpRight, Minus, Plus } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

import { trackProjectClick } from '@/lib/analytics';
import type { Project } from '@/types';

import { INDEX_PROJECTS, INK, TONE, cover, headline, shortName } from './ink';

const EASE = [0.16, 1, 0.3, 1] as const;
const LABEL = 'font-mono text-[11px] uppercase tracking-[0.14em]';

function Detail({ project }: { project: Project }) {
  const media = cover(project);
  return (
    <div className="grid gap-x-9 gap-y-6 pb-10 pt-1 md:grid-cols-12 md:pl-[60px]">
      <div className="md:col-span-7">
        <p className={LABEL} style={{ color: INK.faint }}>
          The problem
        </p>
        <p className="mt-2 text-[14.5px] leading-[1.65]" style={{ color: INK.body }}>
          {project.problem}
        </p>
        <p className={`mt-5 ${LABEL}`} style={{ color: INK.faint }}>
          What I built
        </p>
        <ul className="mt-2 flex flex-col gap-2">
          {project.approach.map((step) => (
            <li key={step} className="flex gap-3 text-[14px] leading-[1.6]" style={{ color: INK.body }}>
              <span className="mt-[10px] h-px w-3 shrink-0" style={{ background: TONE[project.proofTone] }} aria-hidden="true" />
              {step}
            </li>
          ))}
        </ul>
        <p className={`mt-5 ${LABEL}`} style={{ color: INK.faint }}>
          Result
        </p>
        <p className="mt-2 text-[14.5px] leading-[1.65]" style={{ color: INK.bright }}>
          {project.result}
        </p>
      </div>
      <div className="md:col-span-5">
        {media ? (
          <div className="relative aspect-[16/10] overflow-hidden rounded-xl border" style={{ borderColor: INK.line, background: '#101218' }}>
            <Image src={media.src} alt={media.alt} fill sizes="(max-width: 768px) 100vw, 360px" className="object-cover object-left-top" />
          </div>
        ) : null}
        <p className="mt-4 text-[12.5px]" style={{ color: INK.dim }}>
          {project.category} · {project.techStack.join(' · ')}
        </p>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-medium">
          <Link
            href={`/projects/${project.id}`}
            onClick={() => trackProjectClick(project.id, 'index')}
            className="inline-flex items-center gap-1"
            style={{ color: '#c7d9ff' }}
          >
            Full case study <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
          {project.links.map((item) => (
            <a key={item.href} href={item.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1" style={{ color: INK.body }}>
              {item.label} <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Every project as one row: its name in large type, what it is, and the figure that matters. Pointing
 * at a row dims the rest and shows its picture; clicking opens the story in
 * place; the arrow at the end of each row is a plain link to the full write-up,
 * so nothing here depends on hover.
 */
export default function ProjectIndex() {
  const [hovered, setHovered] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  /** The preview pictures are only fetched once a mouse reaches the list. */
  const [armed, setArmed] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const followX = useSpring(x, { stiffness: 240, damping: 26, mass: 0.6 });
  const followY = useSpring(y, { stiffness: 240, damping: 26, mass: 0.6 });
  const showPreview = hovered !== null && hovered !== open;

  return (
    <div
      onPointerMove={(event) => {
        if (event.pointerType !== 'mouse') return;
        if (!armed) setArmed(true);
        // Below the pointer, over the dimmed rows, so it never covers the row being read.
        x.set(Math.min(event.clientX + 24, window.innerWidth - 440));
        y.set(event.clientY > window.innerHeight - 330 ? event.clientY - 290 : event.clientY + 40);
      }}
      onPointerLeave={() => setHovered(null)}
    >
      <ul>
        {INDEX_PROJECTS.map((project, i) => {
          const isOpen = open === project.id;
          const dimmed = hovered !== null && hovered !== project.id && !isOpen;
          const top = headline(project);
          return (
            <li
              key={project.id}
              className="border-t transition-opacity duration-300"
              style={{ borderColor: INK.line, opacity: dimmed ? 0.32 : 1 }}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') setHovered(project.id);
              }}
            >
              <div className="grid grid-cols-[minmax(0,1fr)_36px] items-center gap-2">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`project-${project.id}`}
                  onClick={() => setOpen(isOpen ? null : project.id)}
                  className="group grid w-full grid-cols-[28px_minmax(0,1fr)_22px] items-baseline gap-x-4 gap-y-1 py-5 text-left md:grid-cols-[40px_minmax(0,1.5fr)_minmax(0,1fr)_22px] md:gap-x-5 md:py-6"
                >
                  <span className="font-mono text-[12px]" style={{ color: INK.faint }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0">
                    <span
                      className="block truncate text-[clamp(24px,2.9vw,42px)] font-semibold leading-[1.1] tracking-[-0.03em] transition-transform duration-300 ease-out md:group-hover:translate-x-2"
                      style={{ color: INK.bright }}
                    >
                      {shortName(project)}
                    </span>
                    <span className="mt-1.5 block text-[14.5px] leading-[1.45]" style={{ color: INK.body }}>
                      {project.what}
                    </span>
                  </span>
                  <span className="text-[14px] leading-[1.45] max-md:col-start-2">
                    <span className="font-semibold" style={{ color: TONE[project.proofTone] }}>
                      {top.figure}
                    </span>
                    <span className="block" style={{ color: INK.dim }}>
                      {top.caption}
                    </span>
                  </span>
                  <span className="self-center justify-self-end max-md:col-start-3 max-md:row-start-1" style={{ color: INK.dim }} aria-hidden="true">
                    {isOpen ? <Minus size={18} /> : <Plus size={18} />}
                  </span>
                </button>
                <Link
                  href={`/projects/${project.id}`}
                  onClick={() => trackProjectClick(project.id, 'index')}
                  aria-label={`${project.name}: full case study`}
                  className="grid h-9 w-9 place-items-center rounded-full border transition-colors hover:bg-[rgba(255,255,255,0.08)]"
                  style={{ borderColor: INK.line, color: INK.body }}
                >
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
              <AnimatePresence initial={false}>
                {isOpen ? (
                  <motion.div
                    id={`project-${project.id}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.36, ease: EASE }}
                    className="overflow-hidden"
                  >
                    <Detail project={project} />
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
      <div className="border-t" style={{ borderColor: INK.line }} />

      {/* The picture that follows the pointer. Moved with transforms only. */}
      <motion.div className="pointer-events-none fixed left-0 top-0 z-30 max-md:hidden" style={{ x: followX, y: followY }} aria-hidden="true">
        <motion.div
          className="relative h-[250px] w-[400px] overflow-hidden rounded-xl border"
          style={{ borderColor: 'rgba(255,255,255,0.14)', background: '#14161c', boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}
          initial={false}
          animate={{ opacity: showPreview ? 1 : 0, scale: showPreview ? 1 : 0.92 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
        >
          {armed
            ? INDEX_PROJECTS.map((project) => {
                const media = cover(project);
                const top = headline(project);
                return (
                  <div key={project.id} className="absolute inset-0 transition-opacity duration-200" style={{ opacity: hovered === project.id ? 1 : 0 }}>
                    {media ? (
                      <Image src={media.src} alt="" fill sizes="400px" className="object-cover object-left-top" />
                    ) : (
                      <div className="flex h-full flex-col justify-end p-6">
                        <p className="text-[64px] font-semibold leading-none tracking-[-0.04em]" style={{ color: TONE[project.proofTone] }}>
                          {top.figure}
                        </p>
                        <p className="mt-2 text-[13px]" style={{ color: INK.body }}>
                          {top.caption}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })
            : null}
        </motion.div>
      </motion.div>
    </div>
  );
}
