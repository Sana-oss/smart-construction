// Public API of the knowledge module. Other code imports ONLY from "@/modules/knowledge".
// See docs/system_architecture.md section 4 for the tables and features this module owns.
// Built so far: the phase guide «دليل المرحلة» (3.6 slice 1; FR-KNW-01, FR-KNW-02; 28 Nov 2026), behind the flag 'assistant'.

export { PhaseGuideScreen } from './ui/PhaseGuideScreen';
export { getPhaseGuideView } from './ui/queries';
export { knowledgeTextAr } from './ui/messages.ar';
export { phaseGuidePath } from './ui/routes';
export type { PhaseGuide } from './domain/phase-guide';
