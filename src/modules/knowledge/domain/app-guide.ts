// The app guide of the assistant: which screen does what, so the assistant can point the user to the right screen (FR-KNW-03,
// ai_scope §2 «توجيه المالك إلى الشاشة المناسبة»; owner's decision of 2 Dec 2026: phase A of docs/ai_agent_audit.md, READ ONLY).
// Pure: no network, no database, no React.
//
// Decisions:
//  - The screens are data written by the app (src/app/_shell/screen-registry.ts, the only layer that may import every module, R2).
//    The model never writes a link: it names a screen by its marker [S1], [S2] …, and the domain turns the marker into the screen the
//    app gave. A marker the model was not given refuses the answer.
//  - The user sees only screens they may open: money screens only with money access (D11), owner screens only for the owner, and only
//    screens whose feature flag is on (R6).
//  - The texts are usage texts («تسجيل مصروف جديد»), never engineering content (CLAUDE.md).

/**
 * Who may open a screen (the same needs as the app's RequireAccess): every member, a member who may see money (D11), one who may write
 * money, phases and quantities (the owner and the old editor), or the owner only.
 */
export type ScreenAccess = 'member' | 'money' | 'write' | 'owner';

export interface GuideScreen {
  /** A stable id: the design's screen id (S14.1), or a short name for a screen without one (readiness). */
  id: string;
  /** Its title as the user sees it in the app. */
  title: string;
  /** What the user does there, one short sentence. */
  does: string;
  /** Where it is in this app: always a path starting with «/». */
  path: string;
  access: ScreenAccess;
  /** The feature flag that hides it, or null. */
  flag: string | null;
}

export interface GuideViewer {
  canSeeMoney: boolean;
  canWriteMoney: boolean;
  isOwner: boolean;
}

/** At most this many screens go with a question (the prompt stays short). */
export const SCREENS_MAX = 60;
/** At most this many «افتح الشاشة» buttons under one answer. */
export const SCREEN_LINKS_MAX = 3;

/** A path of this app: starts with one «/», no spaces. Never another site. */
export const isInternalPath = (path: string): boolean => /^\/(?!\/)\S*$/.test(path);

const allowed = (access: ScreenAccess, v: GuideViewer) =>
  access === 'member' ||
  (access === 'money' && (v.canSeeMoney || v.isOwner)) ||
  (access === 'write' && (v.canWriteMoney || v.isOwner)) ||
  (access === 'owner' && v.isOwner);

/** The screens this user may open, in the registry's order: access (D11), feature flags (R6), a path of this app. */
export function visibleScreens(all: readonly GuideScreen[], viewer: GuideViewer, flagsOn: ReadonlySet<string>): GuideScreen[] {
  return all
    .filter((s) => (s.flag === null || flagsOn.has(s.flag)) && allowed(s.access, viewer) && isInternalPath(s.path))
    .slice(0, SCREENS_MAX);
}

/** The screens with their markers S1, S2 … as the model sees them. */
export function usableScreens(screens: readonly GuideScreen[]): { marker: string; screen: GuideScreen }[] {
  return screens.slice(0, SCREENS_MAX).map((screen, i) => ({ marker: `S${i + 1}`, screen }));
}
