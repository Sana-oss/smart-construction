// Public API of the notifications module. Other code imports ONLY from "@/modules/notifications".
// Owns tables: notification_settings, notification_log (0001, 0037), alert_log (0059, D18: the daily task and payment alerts), support_requests (0061). The weekly report is computed by the database (weekly_report_v) and
// carried by n8n (n8n/weekly-report.workflow.json); this module keeps the owner's settings and shows the last sends.

export { WEEKDAYS, DEFAULT_WEEKDAY, validateReportSettings, type Weekday } from './domain/weekly-report';
export { WeeklyReportScreen } from './ui/WeeklyReportScreen';
export { getWeeklyReportSettings, saveWeeklyReportSettings } from './ui/report-save';
export { reportTextAr, reportErrorsAr, reportFailedAr, weekdayAr } from './ui/messages.ar';
export { WEEKLY_REPORT_PATH } from './ui/routes';
export type { ReportFormState } from './ui/report-form-state';
// The weekly job (decision D17, 6 Dec 2026): the app sends the report that n8n carried until the n8n Cloud trial ended.
export { runWeeklyReports } from './ui/weekly-job';
// «الدعم والتواصل» (FR-NTF-08, 0061): a message from any member to the team, saved and mailed to SUPPORT_EMAIL.
export { SupportScreen } from './ui/SupportScreen';
export { sendSupport, getMySupportMessages } from './ui/support-save';
export { supportTextAr } from './ui/messages.ar';
export { SUPPORT_PATH } from './ui/routes';
export type { SupportFormState } from './ui/support-form-state';
export { SUPPORT_HOURLY_LIMIT, type SupportSender } from './domain/support';
