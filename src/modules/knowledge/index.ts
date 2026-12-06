// Public API of the knowledge module. Other code imports ONLY from "@/modules/knowledge".
// See docs/system_architecture.md section 4 for the tables and features this module owns.
// Built so far: the phase guide «دليل المرحلة» (3.6 slice 1; FR-KNW-01, FR-KNW-02; 28 Nov 2026), behind the flag 'assistant'.

export { PhaseGuideScreen } from './ui/PhaseGuideScreen';
export { getPhaseGuideView } from './ui/queries';
export { knowledgeTextAr } from './ui/messages.ar';
export { phaseGuidePath } from './ui/routes';
export type { PhaseGuide } from './domain/phase-guide';

// The assistant (3.6 slice 2; FR-KNW-03, FR-KNW-05; design S32.1, S32.2), behind the same flag 'assistant'. The app composes the facts
// sheet (dashboard) and calls answerQuestion; the knowledge module never reads other modules' data.
export type { FactLine } from './domain/assistant';
export type { KbEntry } from './domain/phase-guide';
export type { AssistantReply } from './application/ask-assistant';
export { answerQuestion } from './ui/assistant-service';
export { AssistantScreen } from './ui/AssistantScreen';
export type { AssistantState } from './ui/assistant-state';
export { assistantTextAr } from './ui/messages.ar';
export { ASSISTANT_PATH } from './ui/routes';
// The app guide (2 Dec 2026, phase A of docs/ai_agent_audit.md, READ ONLY): the app passes the screens a user may open; the assistant
// names one as [S1] and the screen shows an «افتح» link built from the app's own path.
export type { GuideScreen, GuideViewer, ScreenAccess } from './domain/app-guide';
export type { ScreenLink } from './domain/assistant';
export { visibleScreens } from './domain/app-guide';

// Learning videos (0046; owner's decisions of 30 Nov 2026), behind the flag 'videos': proposed YouTube links for each phase and for the
// items of the pre-pour lists and trade packs, unreviewed until an engineer approves them. The app places them on the guide and item pages.
export { VideoList } from './ui/VideoList';
export { getItemVideosView, getPhaseVideosView } from './ui/queries';
export { videoTextAr } from './ui/messages.ar';
export type { LearningVideo } from './domain/videos';
