'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LEETCODE_SECTION_ENABLED } from '@/data/leetcode';
import { PROFILE } from '@/data/profile';

const cardStyle = {
  borderColor: 'rgba(255,255,255,0.08)',
  background: 'rgba(255,255,255,0.025)',
} as const;

/** Everything, for the phone menu: on a phone there is no rail, so this is the page's navigation. */
const NAV_LINKS: ReadonlyArray<{ href: string; label: string; external: boolean }> = [
  { href: PROFILE.resumeHref, label: 'Resume', external: true },
  { href: '/#projects', label: 'Projects', external: false },
  { href: '/#quant', label: 'Quant / ML', external: false },
  { href: '/#research', label: 'Research', external: false },
  ...(LEETCODE_SECTION_ENABLED ? [{ href: '/#leetcode', label: 'LeetCode', external: false }] : []),
  { href: PROFILE.githubUrl, label: 'GitHub', external: true },
  { href: PROFILE.linkedinUrl, label: 'LinkedIn', external: true },
  { href: '/#contact', label: 'Contact', external: false },
];

/**
 * On a computer the header carries only what has to be in reach from anywhere:
 * the work, the one other page, and how to get in touch. The sections, GitHub
 * and LinkedIn are in the rail and the ending of the page itself.
 */
const QUIET_LINKS: ReadonlyArray<{ href: string; label: string; page?: boolean }> = [
  { href: '/#projects', label: 'Projects' },
  { href: '/story', label: 'Story', page: true },
  { href: '/#contact', label: 'Contact' },
];
const quiet = 'px-2.5 py-1.5 text-[13px] transition-colors hover:text-white';

export default function SimpleSiteHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const closeMenu = () => setOpen(false);

  return (
    <header
      className="sticky top-0 z-10 border-b backdrop-blur"
      style={{ borderColor: 'rgba(255,255,255,0.07)', background: 'rgba(15,15,17,0.82)' }}
    >
      {/* As wide as the page below the intro, so the name sits over the rail's left edge. */}
      <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-3 px-6 lg:px-8">
        <a href="#top" className="text-[14px] font-semibold tracking-tight" style={{ color: 'rgba(255,255,255,0.82)' }}>
          James Wright
        </a>

        <div className="flex items-center gap-2">
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Quick links" style={{ color: 'rgba(255,255,255,0.66)' }}>
            {QUIET_LINKS.map((link) =>
              link.page ? (
                <Link key={link.href} href={link.href} className={quiet}>
                  {link.label}
                </Link>
              ) : (
                <a key={link.href} href={link.href} className={quiet}>
                  {link.label}
                </a>
              ),
            )}
            <a
              href={PROFILE.resumeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-2 rounded-md border px-3 py-1.5 text-[12.5px] font-medium transition-colors hover:bg-[rgba(255,255,255,0.07)]"
              style={{ borderColor: 'rgba(255,255,255,0.14)', color: 'rgba(255,255,255,0.88)' }}
            >
              Resume
            </a>
          </nav>

          {/* The interactive side of the site: the terminal the intro ends in. */}
          <a
            href="#terminal"
            onClick={closeMenu}
            className="rounded-md border px-3 py-1.5 font-mono text-[12px] font-medium transition-colors hover:bg-[rgba(134,180,255,0.12)]"
            style={{ borderColor: 'rgba(134,180,255,0.3)', color: '#bcd4ff' }}
          >
            <span aria-hidden="true">&gt;_ </span>Terminal
          </a>

          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-md border lg:hidden"
            style={{ ...cardStyle, color: 'rgba(255,255,255,0.72)' }}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open ? (
        <nav
          id="mobile-nav"
          className="border-t px-6 py-4 lg:hidden"
          style={{ borderColor: 'rgba(255,255,255,0.07)', background: 'rgba(12,13,16,0.96)' }}
          aria-label="Mobile navigation"
        >
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((link) =>
              link.external ? (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeMenu}
                  className="rounded-md border px-3 py-2.5 text-[13px]"
                  style={{ ...cardStyle, color: 'rgba(255,255,255,0.78)' }}
                >
                  {link.label}
                </a>
              ) : (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={closeMenu}
                  className="rounded-md border px-3 py-2.5 text-[13px]"
                  style={{ ...cardStyle, color: 'rgba(255,255,255,0.78)' }}
                >
                  {link.label}
                </a>
              )
            )}
            <Link
              href="/projects"
              onClick={closeMenu}
              className="rounded-md border px-3 py-2.5 text-[13px]"
              style={{ ...cardStyle, color: 'rgba(255,255,255,0.78)' }}
            >
              Project write-ups
            </Link>
            <Link
              href="/story"
              onClick={closeMenu}
              className="rounded-md border px-3 py-2.5 text-[13px]"
              style={{ ...cardStyle, color: 'rgba(255,255,255,0.78)' }}
            >
              Story
            </Link>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
