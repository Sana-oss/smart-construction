import type { VoiceFormReader } from '@/platform/ai/voice-proposal';
import { ISSUE_SEVERITIES } from '../domain/issue';
import { checkIssueVoice, readIssueLocally, type IssueVoiceProposal } from '../domain/issue-voice';
import { POUR_ELEMENT_TYPES } from '../domain/concrete';
import { checkPourVoice, readPourLocally, type PourVoiceProposal } from '../domain/pour-voice';

// Use cases: from what the user said to a checked PROPOSAL for «تسجيل عيب» and «تسجيل صبة» (owner's request of 6 Dec 2026). The
// pipeline (model chain, then the local reader) is the platform's (platform/ai/voice-proposal.ts); this file gives it each form's
// instructions, domain check and local reader. The model copies what was said; it never computes and never saves (R5, R7).

export interface FieldVoiceContext {
  phases: { id: string; name: string }[];
  /** "YYYY-MM-DD" in Libya. */
  today: string;
  yesterday: string;
  tomorrow: string;
}

const phaseList = (ctx: FieldVoiceContext) => ctx.phases.map((p) => `- ${p.id}: ${p.name}`).join('\n') || '- (لا مراحل)';
const phaseRule = (ctx: FieldVoiceContext) =>
  `- phaseId: معرّف إحدى هذه المراحل فقط، إن ذُكرت باسمها أو بجزء واضح منه، وإن احتمل الكلام أكثر من مرحلة فاتركه فارغًا:\n${phaseList(ctx)}`;

export function buildIssueVoicePrompt(ctx: FieldVoiceContext): string {
  return [
    'أنت تملأ نموذج «تسجيل عيب» في موقع بناء في ليبيا من جملة قالها المستخدم باللهجة الليبية أو بالعربية.',
    'أعد كائن JSON واحدًا فقط، بلا أي نص قبله أو بعده، بهذه المفاتيح، واترك المفتاح فارغًا "" إن لم يُذكر:',
    '{"title": "", "location": "", "description": "", "responsible": "", "severity": "", "phaseId": "", "dueOn": ""}',
    'القواعد:',
    '- title: اسم العيب باختصار (مثل: تشقق في الجدار، تسريب ماء).',
    '- location: مكانه داخل المبنى كما قيل (مثل: الدور الأرضي، الحمام، المحور ب).',
    '- description: ما قيل عن العيب بكلماته، دون إضافة.',
    '- responsible: من سيعالجه إن ذُكر (مثل: المقاول، السباك).',
    `- severity: الأولوية كما قالها المستخدم فقط، واحدة من: ${ISSUE_SEVERITIES.join('، ')} (minor = بسيطة، major = متوسطة، critical = عالية أو عاجلة). لا تحكم أنت على خطورة العيب؛ إن لم تُذكر فاتركها فارغة.`,
    phaseRule(ctx),
    `- dueOn: موعد المعالجة بصيغة YYYY-MM-DD إن ذُكر. «اليوم» = ${ctx.today}، «بكرة/غدًا» = ${ctx.tomorrow}. لا تكتب تاريخًا لم يُذكر.`,
    '- لا تخترع شيئًا لم يُقل.',
  ].join('\n');
}

export function buildPourVoicePrompt(ctx: FieldVoiceContext): string {
  return [
    'أنت تملأ نموذج «تسجيل صبة» خرسانة في موقع بناء في ليبيا من جملة قالها المستخدم باللهجة الليبية أو بالعربية.',
    'أعد كائن JSON واحدًا فقط، بلا أي نص قبله أو بعده، بهذه المفاتيح، واترك المفتاح فارغًا "" إن لم يُذكر:',
    '{"element": "", "elementType": "", "pouredOn": "", "supplier": "", "qtyM3": "", "cubeSamples": "", "phaseId": ""}',
    'القواعد:',
    '- element: العنصر الذي صُبّ كما قيل (مثل: سقف الدور الأرضي، قواعد المحور أ).',
    `- elementType: واحد فقط من: ${POUR_ELEMENT_TYPES.join('، ')} (footing = قواعد أو ميدات أو لبشة، column = أعمدة، beam = جسور أو كمرات، slab = سقف أو بلاطة، other = غير ذلك). اتركه فارغًا إن لم يتضح.`,
    `- pouredOn: يوم الصب بصيغة YYYY-MM-DD. «اليوم» = ${ctx.today}، «أمس» = ${ctx.yesterday}. لا تكتب تاريخًا لم يُذكر.`,
    '- supplier: المصنع أو المورد إن ذُكر.',
    '- qtyM3: الكمية بالمتر المكعب كما قيلت، بالأرقام فقط. لا تحسبها من أبعاد.',
    '- cubeSamples: عدد مكعبات الاختبار أو العينات إن ذُكر، رقم صحيح.',
    phaseRule(ctx),
    '- لا تملأ أي قيمة هندسية أخرى (الرتبة، أيام المعالجة، فك الشدة): هذه ينقلها المالك من المهندس.',
    '- لا تخترع شيئًا لم يُقل.',
  ].join('\n');
}

export function issueVoiceReader(ctx: FieldVoiceContext): VoiceFormReader<IssueVoiceProposal> {
  const phaseIds = ctx.phases.map((p) => p.id.toLowerCase());
  return { system: buildIssueVoicePrompt(ctx), check: (raw) => checkIssueVoice(raw, { phaseIds }), readLocally: (said) => readIssueLocally(said, ctx) };
}

export function pourVoiceReader(ctx: FieldVoiceContext): VoiceFormReader<PourVoiceProposal> {
  const phaseIds = ctx.phases.map((p) => p.id.toLowerCase());
  return {
    system: buildPourVoicePrompt(ctx),
    check: (raw) => checkPourVoice(raw, { phaseIds, today: ctx.today }),
    readLocally: (said) => readPourLocally(said, ctx),
  };
}
