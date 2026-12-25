"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/utils/cn";

export type WowAnimationType =
  | "fadeIn"
  | "fadeInUp"
  | "fadeInLeft"
  | "fadeInRight"
  | "bounceIn"
  | "tada";

/**
 * React IntersectionObserver replacement for wow.js + animate.css entrance animations.
 */
export function WowReveal({
  animation = "fadeInUp",
  durationMs = 950,
  delayMs = 0,
  className,
  children,
}: {
  animation?: WowAnimationType;
  durationMs?: number;
  delayMs?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        visible ? `wow-${animation}` : "opacity-0",
        className
      )}
      style={
        visible
          ? {
              animationDuration: `${durationMs}ms`,
              animationDelay: `${delayMs}ms`,
            }
          : undefined
      }
    >
      {children}
    </div>
  );
}

/**
 * Smooth swing counter animation matching Pharmez counter.js.
 */
export function AnimatedCounter({
  target,
  durationMs = 1600,
  className,
}: {
  target: number;
  durationMs?: number;
  className?: string;
}) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.ceil(eased * target));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs]);

  return <span className={className}>{value}</span>;
}

/**
 * Pulsing floating back-to-top button matching Pharmez #button + spineer keyframes.
 */
export function BackToTopButton() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShow(window.scrollY > 280);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!show) return null;

  return (
    <button
      id="pharmez-back-to-top"
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Back to top"
    >
      <ArrowUp className="h-5 w-5" />
    </button>
  );
}
