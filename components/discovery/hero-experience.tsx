"use client";

import { useEffect, type ReactNode } from "react";
import { useAnimate } from "motion/react-mini";

/** Enhance the server-rendered hero; nothing starts hidden or waits for JS. */
export function HeroExperience({ children }: { children: ReactNode }) {
  const [scope, animate] = useAnimate<HTMLElement>();

  useEffect(() => {
    const root = scope.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!root || !Element.prototype.animate || reduced.matches) return;

    const entrances = Array.from(
      root.querySelectorAll<HTMLElement>("[data-hero-enter]"),
    );
    const scene = root.querySelector<HTMLElement>(".hero-scene");
    const photos = Array.from(
      root.querySelectorAll<HTMLElement>(".hero-photo"),
    );
    const underline = root.querySelector<SVGPathElement>(
      ".hero-underline path",
    );
    const controls: ReturnType<typeof animate>[] = [];
    const ease = [0.22, 1, 0.36, 1] as const;

    // A restored scroll position should never replay an offscreen entrance.
    if (root.getBoundingClientRect().top >= -80) {
      entrances.forEach((element, index) => {
        controls.push(
          animate(
            element,
            { transform: ["translateY(22px)", "none"] },
            { duration: 0.7, delay: index * 0.075, ease },
          ),
        );
      });
      // Keep captions and carousel controls stationary, including during clicks.
      photos.forEach((photo) => {
        controls.push(
          animate(
            photo,
            {
              transform: ["scale(1.045)", "none"],
            },
            { duration: 0.9, delay: 0.12, ease },
          ),
        );
      });
      if (underline) {
        controls.push(
          animate(
            underline,
            { strokeDashoffset: [1, 0] },
            { duration: 0.8, delay: 0.35, ease },
          ),
        );
      }
    }

    let frame = 0;
    function resetDepth() {
      cancelAnimationFrame(frame);
      scene?.style.removeProperty("--hero-tilt-x");
      scene?.style.removeProperty("--hero-tilt-y");
    }
    function settle() {
      controls.forEach((control) => control.cancel());
      [...entrances, ...photos, underline].forEach((element) => {
        element?.style.removeProperty("opacity");
        element?.style.removeProperty("transform");
        element?.style.removeProperty("stroke-dashoffset");
      });
      resetDepth();
    }
    function trackPointer(event: PointerEvent) {
      if (
        !scene ||
        !pointer.matches ||
        reduced.matches ||
        event.pointerType === "touch"
      )
        return;
      if (scene.matches(":focus-within")) return;
      const bounds = scene.getBoundingClientRect();
      const x = Math.max(
        -0.5,
        Math.min(0.5, (event.clientX - bounds.left) / bounds.width - 0.5),
      );
      const y = Math.max(
        -0.5,
        Math.min(0.5, (event.clientY - bounds.top) / bounds.height - 0.5),
      );
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        scene.style.setProperty("--hero-tilt-x", `${-y * 3}deg`);
        scene.style.setProperty("--hero-tilt-y", `${x * 3}deg`);
      });
    }
    function onPreferenceChange() {
      if (reduced.matches) settle();
      if (!pointer.matches) resetDepth();
    }
    root.addEventListener("focusin", settle);
    root.addEventListener("pointerdown", settle);
    scene?.addEventListener("pointermove", trackPointer);
    scene?.addEventListener("pointerleave", resetDepth);
    reduced.addEventListener("change", onPreferenceChange);
    pointer.addEventListener("change", onPreferenceChange);
    return () => {
      settle();
      root.removeEventListener("focusin", settle);
      root.removeEventListener("pointerdown", settle);
      scene?.removeEventListener("pointermove", trackPointer);
      scene?.removeEventListener("pointerleave", resetDepth);
      reduced.removeEventListener("change", onPreferenceChange);
      pointer.removeEventListener("change", onPreferenceChange);
    };
  }, [animate, scope]);

  return (
    <section ref={scope} className="hero hero-experience">
      {children}
    </section>
  );
}
