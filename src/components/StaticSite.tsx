import { LEETCODE_SECTION_ENABLED } from '@/data/leetcode';

import SiteBody from './body/SiteBody';
import DeskHero from './hero/DeskHero';
import SimpleAmbientGrainLayer from './SimpleAmbientGrainLayer';
import SimpleLeetCodeSection from './SimpleLeetCodeSection';
import SimpleSiteHeader from './SimpleSiteHeader';

/**
 * How long the experience chart's time axis is: months from August 2025, when
 * the first of the term-time roles began, up to and including this month.
 */
function monthsSinceAugust2025(now: Date) {
  return Math.max(12, (now.getFullYear() - 2025) * 12 + (now.getMonth() - 7) + 1);
}

/**
 * The home page: the playable intro, then everything else. The intro is in
 * ./hero and the page below it in ./body; this file only puts them together.
 */
export default function StaticSite() {
  const now = new Date();

  return (
    <div id="simple-site" style={{ background: 'var(--os-bg)', color: 'var(--os-text)' }}>
      <SimpleAmbientGrainLayer />
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <SimpleSiteHeader />

      <main id="main">
        <DeskHero />
        <SiteBody
          axis={monthsSinceAugust2025(now)}
          year={now.getFullYear()}
          // Hidden until NeetCode 150 is complete — flip LEETCODE_SECTION_ENABLED in src/data/leetcode.ts.
          leetcode={
            LEETCODE_SECTION_ENABLED ? (
              <>
                <h3 className="pb-5 font-mono text-[11.5px] uppercase tracking-[0.14em]" style={{ color: 'rgba(255,255,255,0.44)' }}>
                  LeetCode progress
                </h3>
                <SimpleLeetCodeSection />
              </>
            ) : undefined
          }
        />
      </main>
    </div>
  );
}
