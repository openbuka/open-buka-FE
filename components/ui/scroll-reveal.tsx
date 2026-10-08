"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Opt-in, one-time reveals. Content stays visible without enhancement. */
export function ScrollReveal({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scope = root.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (
      !scope ||
      motion.matches ||
      !window.IntersectionObserver ||
      !Element.prototype.animate
    )
      return;

    const running = new Map<Element, Animation>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const element = entry.target as HTMLElement;
          observer.unobserve(element);
          // Skip content already passed by a fast scroll, hash jump, or focus.
          if (
            motion.matches ||
            entry.boundingClientRect.bottom <= 0 ||
            element.matches(":focus-within, :hover")
          )
            continue;

          const group = element.closest("[data-reveal-group]");
          const index = group
            ? Array.from(group.querySelectorAll("[data-reveal]")).indexOf(
                element,
              )
            : 0;
          const compact = window.matchMedia("(max-width: 760px)").matches;
          const animation = element.animate(
            [
              {
                opacity: 0.2,
                transform: `translate3d(0, ${compact ? 10 : 14}px, 0)`,
              },
              { opacity: 1, transform: "none" },
            ],
            {
              duration: compact ? 460 : 560,
              delay: Math.min(Math.max(index, 0), 2) * 50,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              fill: "backwards",
            },
          );
          running.set(element, animation);
          animation.addEventListener("finish", () => running.delete(element), {
            once: true,
          });
        }
      },
      { threshold: 0.01, rootMargin: "0px 0px 40px 0px" },
    );

    // Leave the initial viewport, including restored scroll positions, alone.
    scope.querySelectorAll<HTMLElement>("[data-reveal]").forEach((element) => {
      if (element.getBoundingClientRect().top >= window.innerHeight)
        observer.observe(element);
    });

    function finishInteraction(event: Event) {
      if (!(event.target instanceof Element)) return;
      for (const [element, animation] of running) {
        if (element.contains(event.target)) {
          animation.cancel();
          running.delete(element);
        }
      }
    }
    function stopMotion() {
      if (!motion.matches) return;
      observer.disconnect();
      running.forEach((animation) => animation.cancel());
      running.clear();
    }
    scope.addEventListener("focusin", finishInteraction);
    scope.addEventListener("pointerover", finishInteraction);
    motion.addEventListener("change", stopMotion);
    return () => {
      observer.disconnect();
      running.forEach((animation) => animation.cancel());
      scope.removeEventListener("focusin", finishInteraction);
      scope.removeEventListener("pointerover", finishInteraction);
      motion.removeEventListener("change", stopMotion);
    };
  }, []);

  return <div ref={root}>{children}</div>;
}
