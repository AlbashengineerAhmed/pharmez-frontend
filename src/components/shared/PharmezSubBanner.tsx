import React from "react";
import Link from "next/link";
import { WowReveal } from "./PharmezAnimations";

export function PharmezSubBanner({
  title,
  subtitle,
  breadcrumbs,
}: {
  title: string;
  subtitle: string;
  breadcrumbs: { label: string; href?: string }[];
}) {
  return (
    <div className="br-30 relative overflow-hidden bg-gradient-to-br from-[#13294e] via-[#204885] to-[#2d5ea8] px-6 py-14 text-center text-white shadow-lg sm:px-12 sm:py-18">
      <div className="pointer-events-none absolute -end-20 -top-20 h-64 w-64 rounded-full bg-[#ffb000]/18 blur-3xl" />
      <WowReveal animation="fadeInUp" durationMs={850} className="relative z-10 mx-auto max-w-3xl space-y-5">
        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        <p className="mx-auto max-w-2xl text-base text-[#efece4] sm:text-lg">
          {subtitle}
        </p>
        <div className="inline-flex items-center gap-3 rounded-full border border-white/15 bg-[#efece4]/12 px-6 py-3 text-sm font-semibold">
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={crumb.label}>
              {idx > 0 && <span className="h-1.5 w-1.5 rounded-full bg-[#ffb000]" />}
              {crumb.href ? (
                <Link
                  href={crumb.href}
                  className="text-white transition-colors hover:text-[#ffb000]"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-[#ffb000]">{crumb.label}</span>
              )}
            </React.Fragment>
          ))}
        </div>
      </WowReveal>
    </div>
  );
}
