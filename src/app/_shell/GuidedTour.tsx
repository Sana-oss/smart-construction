'use client';

// The guided tour «جولة في التطبيق» (phase B of docs/ai_agent_audit.md; owner's decision of 2 Dec 2026: no library). Shown on the home
// screen when it opens with ?tour=1. It highlights one part of the screen at a time (an element with data-tour="…"), with a short
// explanation and «السابق / التالي / إنهاء». It reads nothing and writes nothing. The rules (which steps, where the bubble goes, the
// highlight's box) are in tour.ts and unit-tested; this file only measures the page and draws.
// Accessibility: a modal dialog with a title, focus on its main button, Escape ends the tour; no motion with prefers-reduced-motion.

import { useCallback, useEffect, useRef, useState } from 'react';
import { tourTextAr as t } from '../messages.ar';
import { bubblePlacement, isTall, presentSteps, spotlight, TOUR_SEEN_KEY, type Box, type TourStep } from './tour';
import styles from './tour.module.css';

const PAD = 6;
const element = (anchor: string) => document.querySelector<HTMLElement>(`[data-tour="${CSS.escape(anchor)}"]`);
const visible = (anchor: string) => {
  const el = element(anchor);
  return !!el && el.getClientRects().length > 0;
};
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// The "seen" mark (tourStart in tour.ts). A browser that keeps no storage counts as "seen", so the tour never comes back on every visit.
const seenHere = () => {
  try {
    return window.localStorage.getItem(TOUR_SEEN_KEY) === '1';
  } catch {
    return true;
  }
};
const markSeen = () => {
  try {
    window.localStorage.setItem(TOUR_SEEN_KEY, '1');
  } catch {
    // Nothing to keep: see seenHere.
  }
};

/** `once`: open only if this device has not seen the tour (a member's first visit). Closing it, any way, marks it seen. */
export function GuidedTour({ steps, once = false }: { steps: readonly TourStep[]; once?: boolean }) {
  const [shown, setShown] = useState<TourStep[] | null>(null);
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [place, setPlace] = useState<'top' | 'bottom'>('bottom');
  const mainButton = useRef<HTMLButtonElement>(null);

  // The steps whose element is on this page (a member without money has fewer). Measured once the page is drawn.
  useEffect(() => {
    setShown(once && seenHere() ? [] : presentSteps(steps, visible));
  }, [steps, once]);

  const step = shown?.[index] ?? null;

  const measure = useCallback(() => {
    if (!step) return;
    const el = element(step.anchor);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const target = { top: r.top, left: r.left, width: r.width, height: r.height };
    setBox(spotlight(target, PAD, { width: window.innerWidth, height: window.innerHeight }));
    setPlace(bubblePlacement(target, window.innerHeight));
  }, [step]);

  // Bring the step's element into view, then follow it while anything scrolls or the screen turns.
  useEffect(() => {
    if (!step) return;
    const el = element(step.anchor);
    // A tall element (see isTall) goes to the top of the screen, so its first lines are highlighted and the bubble sits below them.
    const tall = !!el && isTall({ top: 0, left: 0, width: 0, height: el.getBoundingClientRect().height }, window.innerHeight);
    el?.scrollIntoView({ block: tall ? 'start' : 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    measure();
    const frame = requestAnimationFrame(measure);
    document.addEventListener('scroll', measure, { capture: true, passive: true });
    window.addEventListener('resize', measure);
    mainButton.current?.focus();
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('scroll', measure, { capture: true });
      window.removeEventListener('resize', measure);
    };
  }, [step, measure]);

  const close = useCallback(() => {
    setShown([]);
    markSeen();
    // Drop ?tour=1 (or ?welcome=1) so going back or reloading does not start it again.
    window.history.replaceState(null, '', window.location.pathname);
  }, []);

  useEffect(() => {
    if (!step) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [step, close]);

  if (!shown || !step || !box) return null;
  const last = index === shown.length - 1;

  return (
    <div className={styles.layer} data-tour-layer="">
      {/* Coordinates from getBoundingClientRect are physical (see tour.ts), hence top/left here. */}
      <div className={styles.spot} style={{ top: box.top, left: box.left, width: box.width, height: box.height }} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        className={`${styles.bubble} ${place === 'top' ? styles.atTop : styles.atBottom}`}
      >
        <small className={styles.count}>{t.count(index + 1, shown.length)}</small>
        <h2 id="tour-title" className={styles.title}>
          {step.title}
        </h2>
        <p id="tour-body" className={styles.body}>
          {step.body}
        </p>
        <div className={styles.buttons}>
          <button ref={mainButton} type="button" className={styles.primary} onClick={() => (last ? close() : setIndex(index + 1))}>
            {last ? t.done : t.next}
          </button>
          {index > 0 && (
            <button type="button" className={styles.secondary} onClick={() => setIndex(index - 1)}>
              {t.back}
            </button>
          )}
          {!last && (
            <button type="button" className={styles.link} onClick={close}>
              {t.skip}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
