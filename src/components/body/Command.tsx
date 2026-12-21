'use client';

import { useInView } from 'framer-motion';
import { useRef } from 'react';

import { INK } from './ink';

/**
 * One line of the terminal session, printed on the page as a label. It types
 * itself once, the first time it is seen (see `.cmd` in globals.css); the
 * heading under it is the real heading, so this is hidden from screen readers.
 */
export function Command({ children }: { children: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const seen = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  return (
    <p ref={ref} className="cmd font-mono text-[12.5px]/[20px]" data-seen={seen} aria-hidden="true">
      <span style={{ color: INK.dim }}>~ $ </span>
      <span style={{ color: '#fff' }}>
        {Array.from(children, (character, i) => (
          <span key={i} data-ch style={{ transitionDelay: `${i * 22}ms` }}>
            {character}
          </span>
        ))}
      </span>
    </p>
  );
}

export function SectionHead({ id, command, title, note }: { id: string; command: string; title: string; note?: string }) {
  return (
    <div className="pb-8">
      <Command>{command}</Command>
      <h2 id={id} className="mt-2 text-[clamp(32px,3.6vw,52px)] font-semibold leading-[1] tracking-[-0.035em]" style={{ color: INK.bright }}>
        {title}
      </h2>
      {note ? (
        <p className="mt-3 max-w-[640px] text-[14px] leading-[1.55]" style={{ color: INK.dim }}>
          {note}
        </p>
      ) : null}
    </div>
  );
}
