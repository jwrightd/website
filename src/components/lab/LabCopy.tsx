import type { ReactNode } from "react";

import { HERO_CTAS, HERO_PROOF, RECRUITER_PATH } from "@/data/highlights";

/**
 * The identity block every concept has to leave room for: who, proof, and the
 * calls to action, readable on the first frame. Buttons are inert in the lab.
 */
export default function LabCopy({
  hideName = false,
  align = "bottom",
  scrim = false,
  children,
}: {
  /** For concepts that set the name inside the scene itself. */
  hideName?: boolean;
  /** `middle` centres the block on wide screens and pins it to the top on narrow ones. */
  align?: "bottom" | "middle";
  /** Darkens the side of the stage behind the copy, for scenes that run under it. */
  scrim?: boolean;
  /** Concept-specific readout, shown under the buttons. */
  children?: ReactNode;
}) {
  return (
    <>
      {scrim && (
        <div
          className="pointer-events-none absolute inset-0 lg:hidden"
          style={{
            background:
              "linear-gradient(180deg, rgba(7,9,14,0.94) 0%, rgba(7,9,14,0.8) 34%, rgba(7,9,14,0) 56%)",
          }}
          aria-hidden="true"
        />
      )}
      {scrim && (
        <div
          className="pointer-events-none absolute inset-0 hidden lg:block"
          style={{
            background:
              "linear-gradient(90deg, rgba(7,9,14,0.92) 0%, rgba(7,9,14,0.7) 32%, rgba(7,9,14,0) 58%)",
          }}
          aria-hidden="true"
        />
      )}
      <div
        className={`pointer-events-none absolute left-6 right-6 z-[1] max-w-[440px] lg:left-10 lg:right-auto ${
          align === "middle"
            ? "top-6 lg:top-1/2 lg:-translate-y-1/2"
            : "bottom-6 lg:bottom-9"
        }`}
      >
        {!hideName && (
          <>
            <p
              className="text-[11.5px] font-semibold uppercase tracking-[0.22em]"
              style={{ color: "var(--os-accent)" }}
            >
              {RECRUITER_PATH}
            </p>
            <p
              className="mt-2 whitespace-nowrap text-[clamp(36px,5vw,68px)] font-semibold leading-[1.02] tracking-[-0.03em]"
              style={{ color: "rgba(255,255,255,0.95)" }}
            >
              James Wright
            </p>
          </>
        )}
        <p
          className="mt-3 text-[13px] leading-[1.6] lg:text-[14px]"
          style={{ color: "rgba(255,255,255,0.68)" }}
        >
          {HERO_PROOF}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {HERO_CTAS.map((cta) => (
            <span
              key={cta.id}
              className="rounded-lg border px-3.5 py-1.5 text-[13px] font-medium"
              style={
                cta.tone === "primary"
                  ? {
                      background: "var(--os-accent)",
                      borderColor: "var(--os-accent)",
                      color: "#08101f",
                    }
                  : {
                      borderColor: "rgba(255,255,255,0.12)",
                      background: "rgba(15,17,23,0.72)",
                      color: "rgba(255,255,255,0.82)",
                    }
              }
            >
              {cta.label}
            </span>
          ))}
        </div>
        {children && <div className="pointer-events-auto mt-6">{children}</div>}
      </div>
    </>
  );
}
