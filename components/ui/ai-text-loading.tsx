"use client";

/**
 * Adapted from AI Text Loading by @kokonutui, v1.0.0 (2025-06-26).
 * MIT · https://kokonutui.com · https://github.com/kokonut-labs/kokonutui
 * Lella: real status text, reduced motion, transform/opacity-only animation.
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface AITextLoadingProps {
  texts?: string[];
  className?: string;
  interval?: number;
}
const defaults = ["Sto pensando…", "Elaboro la richiesta…"];
export default function AITextLoading({texts = defaults, className, interval = 1500}: AITextLoadingProps) {
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (reduceMotion || texts.length < 2) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % texts.length), Math.max(500, interval));
    return () => clearInterval(timer);
  }, [interval, texts.length, reduceMotion]);
  const text = texts[index % Math.max(1, texts.length)] || defaults[0];
  return (
    <div className={cn("ai-text-loading", className)} role="status" aria-live="polite" aria-atomic="true">
      <span className="sr-only">{text}</span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={text} aria-hidden="true" className="ai-text-loading-label"
          initial={reduceMotion ? false : {opacity: 0, transform: "translateY(6px)"}}
          animate={{opacity: 1, transform: "translateY(0)"}}
          exit={reduceMotion ? {opacity: 1} : {opacity: 0, transform: "translateY(-6px)"}}
          transition={{duration: reduceMotion ? 0 : 0.2}}>
          <motion.span animate={reduceMotion ? {opacity: 1} : {opacity: [0.65, 1, 0.65]}}
            transition={{duration: 2.5, repeat: Infinity, ease: "easeInOut"}}>{text}</motion.span>
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
