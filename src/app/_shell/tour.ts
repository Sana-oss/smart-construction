// The guided tour «جولة في التطبيق» (phase B of docs/ai_agent_audit.md; owner's decision of 2 Dec 2026: no library). Pure: no DOM, no
// React, so every rule here is unit-tested; GuidedTour.tsx only measures the page and draws.
//
// Decisions:
//  - The tour opens on request (/?tour=1, from «المزيد» or the assistant), and by itself only once for a new user (tourStart below).
//    It reads nothing and writes nothing on the server; the "seen" mark stays on the device.
//  - Each step names an element by its data-tour attribute. A step whose element is not on the page is skipped, so a member without
//    money (no «المصروفات» tab, no quick-expense button, D11) simply gets a shorter tour.
//  - Geometry is in viewport pixels (getBoundingClientRect), which are physical: here top/left are coordinates, not layout, so they do
//    not follow the RTL rule for logical CSS properties.

export interface TourStep {
  /** The value of the element's data-tour attribute. */
  anchor: string;
  title: string;
  body: string;
}

export const TOUR_PARAM = 'tour';
/** Where the tour starts: the home screen, with ?tour=1. */
export const TOUR_PATH = `/?${TOUR_PARAM}=1`;

/**
 * Where the tour opens by itself (owner's decision of 2 Dec 2026, «الجمع بينهما»):
 *  - an owner, once, right after creating the first project (the wizard sends them home with ?welcome=1);
 *  - a member (engineer or contractor, who never sees the wizard), once per device, the first time the home screen opens.
 * Anyone can open it again from «المزيد» or the assistant (?tour=1). The "seen" mark is kept on the device only (no table).
 */
export const TOUR_SEEN_KEY = 'rakeeza.tour-seen';

export type TourStart = 'now' | 'once' | 'no';

/** 'now': open it; 'once': open it unless this device has seen it; 'no': do not. The flag 'tour' (R6) is checked apart. */
export function tourStart(input: { asked: boolean; firstProject: boolean; isOwner: boolean }): TourStart {
  if (input.asked || (input.firstProject && input.isOwner)) return 'now';
  return input.isOwner ? 'no' : 'once';
}

export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** The steps whose element is on the page, in order. */
export function presentSteps(steps: readonly TourStep[], isPresent: (anchor: string) => boolean): TourStep[] {
  return steps.filter((s) => isPresent(s.anchor));
}

/**
 * The share of the screen's height a highlight may take. An element taller than this (the home list on a phone) is scrolled to the
 * top and only its upper part is highlighted, so the bubble keeps the lower part of the screen (live test of 2 Dec 2026).
 */
export const TALL_SHARE = 0.55;

/** Whether the element is too tall to highlight whole with room left for the bubble. */
export function isTall(target: Box, viewportHeight: number): boolean {
  return target.height > viewportHeight * TALL_SHARE;
}

/**
 * The bubble goes on the half of the screen the highlighted element is NOT in, so it never covers it. A tall element starts at the
 * top of the screen, so its bubble goes at the bottom.
 */
export function bubblePlacement(target: Box, viewportHeight: number): 'top' | 'bottom' {
  if (isTall(target, viewportHeight)) return 'bottom';
  return target.top + target.height / 2 > viewportHeight / 2 ? 'top' : 'bottom';
}

/**
 * The highlight around the element: `pad` pixels larger on every side, kept inside the viewport. A tall element is cut at
 * TALL_SHARE of the screen's height.
 */
export function spotlight(target: Box, pad: number, viewport: { width: number; height: number }): Box {
  const top = Math.max(0, target.top - pad);
  const left = Math.max(0, target.left - pad);
  const limit = isTall(target, viewport.height) ? viewport.height * TALL_SHARE : viewport.height;
  const bottom = Math.min(limit, target.top + target.height + pad);
  const right = Math.min(viewport.width, target.left + target.width + pad);
  return { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}
