"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState, type ComponentType } from "react";

/**
 * /lab — working mockups of landing-page directions, one mounted at a time.
 * Not linked from the site and not indexed; delete the folder when a direction
 * is chosen.
 */

interface Concept {
  id: string;
  tab: string;
  title: string;
  pitch: string;
  /** The well-known site or pattern this direction borrows from. */
  basis: string;
  Component: ComponentType;
}

const CONCEPTS: Concept[] = [
  {
    id: "combined",
    tab: "F · All together",
    title: "One short film that ends in a terminal",
    pitch:
      "One desk, one knight, about four screens of scroll. Play Apex first; scrolling lifts a knight out of that game, turns it to glass and scans it to its mesh, then sends it into the monitor as particles. The camera follows them in, and the monitor, which has been logging Apex's searches the whole time, becomes a real terminal. It opens on the search from your game, runs two commands by itself, and then takes clicks or typing. A plain project list follows.",
    basis:
      "Lab mockups B, A, C and E, sharing one scene and one camera. The dive now ends in a terminal instead of the JamesOS desktop, which is the terminal's jamesos command. The knight's tour (D) and the Lorenz attractor are left out.",
    Component: dynamic(() => import("../hero/DeskHero"), { ssr: false }),
  },
  {
    id: "object",
    tab: "A · Glass knight",
    title: "One hero object",
    pitch:
      "A glass knight bends your name as it turns. Scroll runs a scan up the piece. Move the cursor to light it.",
    basis:
      "Hero object that reacts to cursor and scroll, as on landonorris.com (Awwwards Site of the Year 2025).",
    Component: dynamic(() => import("./GlassKnight"), { ssr: false }),
  },
  {
    id: "play",
    tab: "B · Play the engine",
    title: "The hero is a game",
    pitch:
      "You play White against Apex, running in the tab. Every reply shows how many positions it searched and how long it took.",
    basis:
      "Something you can play in the first seconds, as in Bruno Simon's drivable portfolio and Abeto's Messenger.",
    Component: dynamic(() => import("./PlayApex"), { ssr: false }),
  },
  {
    id: "particles",
    tab: "C · Particles",
    title: "One cloud, many shapes",
    pitch:
      "Ninety thousand particles spell your name, then scroll pulls them into a knight, a Lorenz attractor and a surface. The cursor pushes them around.",
    basis:
      "Shader and particle heroes in the style of Lusion and Active Theory. Striking, but this kind never topped the share charts in the research.",
    Component: dynamic(() => import("./ParticleMorph"), { ssr: false }),
  },
  {
    id: "tour",
    tab: "D · Knight's tour",
    title: "A small world with a route through it",
    pitch:
      "A knight hops a full tour of the board as you scroll (every square once), drawing its path. Marked squares are where sections of the site would open.",
    basis:
      "One continuous scene that scroll moves through, as on igloo.inc (Awwwards Site of the Year 2024).",
    Component: dynamic(() => import("./KnightsTour"), { ssr: false }),
  },
  {
    id: "desk",
    tab: "E · The desk",
    title: "One small scene, one camera move",
    pitch:
      "A lamp-lit board on a desk; the cursor steers the lamp. Scroll pulls back to show the desk, then pushes into the monitor, where your OS-style portfolio would take over.",
    basis:
      "A small 3D desk whose screen opens an OS-style site, as in Henry Heffernan's portfolio: the most-liked portfolio clip the research found.",
    Component: dynamic(() => import("./TheDesk"), { ssr: false }),
  },
];

export default function ConceptLab() {
  const [active, setActive] = useState(CONCEPTS[0].id);

  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      if (CONCEPTS.some((concept) => concept.id === id)) setActive(id);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  const concept = CONCEPTS.find((item) => item.id === active) ?? CONCEPTS[0];
  const Active = concept.Component;

  return (
    <div style={{ background: "#0a0c12", color: "rgba(255,255,255,0.9)" }}>
      <header
        className="fixed inset-x-0 top-0 z-20 flex h-14 items-center gap-3 border-b px-4 lg:px-8"
        style={{
          background: "rgba(10,12,18,0.86)",
          borderColor: "rgba(255,255,255,0.08)",
          backdropFilter: "blur(10px)",
        }}
      >
        <span
          className="hidden font-mono text-[11px] uppercase tracking-[0.2em] sm:block"
          style={{ color: "rgba(255,255,255,0.45)" }}
        >
          Concept lab
        </span>
        <nav
          className="flex flex-1 gap-1.5 overflow-x-auto"
          aria-label="Concepts"
        >
          {CONCEPTS.map((item) => {
            const selected = item.id === concept.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => window.scrollTo(0, 0)}
                aria-current={selected ? "page" : undefined}
                className="whitespace-nowrap rounded-lg border px-3 py-1.5 text-[12.5px] font-medium transition-colors"
                style={
                  selected
                    ? {
                        background: "var(--os-accent)",
                        borderColor: "var(--os-accent)",
                        color: "#08101f",
                      }
                    : {
                        borderColor: "rgba(255,255,255,0.12)",
                        color: "rgba(255,255,255,0.78)",
                      }
                }
              >
                {item.tab}
              </a>
            );
          })}
        </nav>
        <Link
          href="/"
          className="whitespace-nowrap rounded-lg border px-3 py-1.5 text-[12.5px] font-medium"
          style={{
            borderColor: "rgba(255,255,255,0.12)",
            color: "rgba(255,255,255,0.78)",
          }}
        >
          Current site ↗
        </Link>
      </header>

      <main className="pt-14">
        <Active key={concept.id} />
        <section className="mx-auto max-w-[760px] px-6 py-24">
          <p
            className="font-mono text-[11px] uppercase tracking-[0.2em]"
            style={{ color: "var(--os-accent)" }}
          >
            {concept.tab}
          </p>
          <h2 className="mt-3 text-[28px] font-semibold tracking-[-0.02em]">
            {concept.title}
          </h2>
          <p
            className="mt-3 text-[15px] leading-[1.65]"
            style={{ color: "rgba(255,255,255,0.68)" }}
          >
            {concept.pitch}
          </p>
          <p
            className="mt-5 text-[13.5px] leading-[1.6]"
            style={{ color: "rgba(255,255,255,0.55)" }}
          >
            <span style={{ color: "rgba(255,255,255,0.8)" }}>
              Borrowed from:{" "}
            </span>
            {concept.basis}
          </p>
          <p
            className="mt-10 text-[13px]"
            style={{ color: "rgba(255,255,255,0.4)" }}
          >
            The rest of the page (projects, research, experience) would follow
            here.
          </p>
        </section>
      </main>
    </div>
  );
}
