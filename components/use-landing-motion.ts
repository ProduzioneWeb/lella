"use client";

import { useEffect } from "react";

/** Progressive enhancement: content remains visible if JS or motion is unavailable. */
export function useLandingMotion() {
  useEffect(() => {
    if (new URLSearchParams(location.search).get("reference") === "true") return;
    const root = document.querySelector<HTMLElement>(".master-shell");
    if (!root || !window.IntersectionObserver || !Element.prototype.animate) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const style = getComputedStyle(root);
    const duration = parseFloat(style.getPropertyValue("--duration-reveal"));
    const stagger = parseFloat(style.getPropertyValue("--reveal-stagger"));
    const distance = style.getPropertyValue("--reveal-distance").trim();
    const easing = style.getPropertyValue("--ease-out").trim();
    const active = new Set<Animation>();
    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || seen.has(entry.target)) continue;
        seen.add(entry.target);
        observer.unobserve(entry.target);
        if (preference.matches || entry.target.contains(document.activeElement)) continue;
        const children = Array.from(entry.target.children).filter(child =>
          !child.matches("dialog, [hidden]")
        );
        children.slice(0, 4).forEach((child, index) => {
          const animation = child.animate([
            { opacity: 0.65, transform: `translateY(${distance})` },
            { opacity: 1, transform: "translateY(0)" },
          ], { duration, delay: index * stagger, easing });
          active.add(animation);
          animation.finished.then(() => active.delete(animation)).catch(() => active.delete(animation));
        });
      }
    }, { threshold: 0.15 });
    // Untransformed content only: preserve the perspective of all product artwork.
    root.querySelectorAll(".problem-section .marketing-heading, .task-layout .marketing-heading, .four-steps .marketing-heading, .steps-grid, .reference-demo-intro .marketing-heading, .passport-heading, .feature-section .marketing-heading, .marketing-memory .marketing-heading, .marketing-trust .marketing-heading").forEach(el => observer.observe(el));
    const cancel = () => { active.forEach(animation => animation.cancel()); active.clear(); };
    const changed = () => { if (preference.matches) cancel(); };
    preference.addEventListener("change", changed);
    root.addEventListener("keydown", cancel);
    return () => { observer.disconnect(); cancel(); preference.removeEventListener("change", changed); root.removeEventListener("keydown", cancel); };
  }, []);
}
