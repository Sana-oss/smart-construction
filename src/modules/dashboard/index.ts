// Public API of the dashboard module. Other code imports ONLY from "@/modules/dashboard".
// Read-only views across modules (L3: may read projects and finance). See docs/system_architecture.md section 4.
export { ProjectSummary } from './ui/ProjectSummary';
export { MemberSummary } from './ui/MemberSummary';
export { summaryTextAr } from './ui/messages.ar';
// The facts sheet the assistant answers from (3.6 slice 2): only computed totals, no personal data.
export { assistantFacts, type FactsInput } from './ui/assistant-facts';
export { getAssistantFacts } from './ui/queries';
