import { describe, expect, it } from 'vitest';
import { bubblePlacement, isTall, presentSteps, spotlight, TALL_SHARE, TOUR_PATH, tourStart, type TourStep } from './tour';

const step = (anchor: string): TourStep => ({ anchor, title: anchor, body: anchor });

describe('TOUR_PATH', () => {
  it('opens the home screen with ?tour=1', () => {
    expect(TOUR_PATH).toBe('/?tour=1');
  });
});

describe('tourStart', () => {
  it('opens when asked (?tour=1), for anyone', () => {
    expect(tourStart({ asked: true, firstProject: false, isOwner: true })).toBe('now');
    expect(tourStart({ asked: true, firstProject: false, isOwner: false })).toBe('now');
  });
  it('opens for an owner right after the first project, and otherwise never by itself', () => {
    expect(tourStart({ asked: false, firstProject: true, isOwner: true })).toBe('now');
    expect(tourStart({ asked: false, firstProject: false, isOwner: true })).toBe('no');
  });
  it('opens once per device for a member (engineer or contractor), who never sees the wizard', () => {
    expect(tourStart({ asked: false, firstProject: false, isOwner: false })).toBe('once');
    expect(tourStart({ asked: false, firstProject: true, isOwner: false })).toBe('once');
  });
});

describe('presentSteps', () => {
  it('skips the steps whose element is not on the page, keeping the order', () => {
    const on = new Set(['home-summary', 'nav-phases']);
    expect(presentSteps([step('home-summary'), step('nav-expenses'), step('nav-phases')], (a) => on.has(a)).map((s) => s.anchor)).toEqual([
      'home-summary',
      'nav-phases',
    ]);
  });
  it('gives no step when nothing is on the page', () => {
    expect(presentSteps([step('a')], () => false)).toEqual([]);
  });
});

describe('bubblePlacement', () => {
  it('puts the bubble at the bottom for an element in the upper half, and at the top for one in the lower half', () => {
    expect(bubblePlacement({ top: 50, left: 0, width: 300, height: 100 }, 800)).toBe('bottom');
    expect(bubblePlacement({ top: 740, left: 0, width: 300, height: 60 }, 800)).toBe('top');
  });
});

describe('isTall', () => {
  it('is true only for an element taller than TALL_SHARE of the screen', () => {
    expect(isTall({ top: 0, left: 0, width: 300, height: 800 * TALL_SHARE }, 800)).toBe(false);
    expect(isTall({ top: 0, left: 0, width: 300, height: 800 * TALL_SHARE + 1 }, 800)).toBe(true);
  });
  it('puts the bubble of a tall element at the bottom, wherever its middle is', () => {
    expect(bubblePlacement({ top: 0, left: 0, width: 300, height: 1200 }, 800)).toBe('bottom');
  });
});

describe('spotlight', () => {
  const viewport = { width: 400, height: 800 };
  it('grows the box by the padding on every side', () => {
    expect(spotlight({ top: 100, left: 50, width: 200, height: 40 }, 8, viewport)).toEqual({ top: 92, left: 42, width: 216, height: 56 });
  });
  it('stays inside the viewport, and cuts a tall element at TALL_SHARE of the screen (room for the bubble)', () => {
    expect(spotlight({ top: 4, left: 0, width: 400, height: 800 }, 8, viewport)).toEqual({
      top: 0,
      left: 0,
      width: 400,
      height: 800 * TALL_SHARE,
    });
  });
  it('is empty for an element entirely off screen', () => {
    expect(spotlight({ top: 900, left: 0, width: 100, height: 20 }, 8, viewport)).toMatchObject({ height: 0 });
  });
});
